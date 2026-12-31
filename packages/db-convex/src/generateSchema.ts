import type { CollectionConfig, Config, Field, Option } from 'payload'

export const MAX_INDEXES_PER_TABLE = 32
export const MAX_FIELDS_PER_INDEX = 16

const PROMOTABLE_FIELD_TYPES = new Set([
  'checkbox',
  'code',
  'date',
  'email',
  'number',
  'radio',
  'select',
  'slug',
  'text',
  'textarea',
])

export type ConvexColumn = {
  name: string
  validator: string
}

export type ConvexIndex = {
  fields: string[]
  name: string
}

export type ConvexTableDef = {
  columns: ConvexColumn[]
  indexes: ConvexIndex[]
  name: string
}

export type SchemaGenerationResult = {
  tables: ConvexTableDef[]
  warnings: string[]
}

function promotableFieldName(field: Field): null | string {
  const fieldName = 'name' in field ? field.name : undefined

  if (typeof fieldName !== 'string') {
    return null
  }

  if (!PROMOTABLE_FIELD_TYPES.has(field.type)) {
    return null
  }

  if ('localized' in field && field.localized) {
    return null
  }

  if ('virtual' in field && Boolean(field.virtual)) {
    return null
  }

  if (field.type === 'select') {
    return field.hasMany ? null : fieldName
  }

  return fieldName
}

function selectValidator(options: Option[]): string {
  const values = options.map((option) =>
    typeof option === 'object' && option !== null ? option.value : option,
  )

  const hasString = values.some((value) => typeof value === 'string')
  const hasNumber = values.some((value) => typeof value === 'number')

  if (hasString && hasNumber) {
    return 'v.optional(v.union(v.string(), v.number()))'
  }

  if (hasNumber) {
    return 'v.optional(v.number())'
  }

  return 'v.optional(v.string())'
}

function validatorFor(field: Field): string {
  switch (field.type) {
    case 'checkbox':
      return 'v.optional(v.boolean())'
    case 'date':
      return 'v.optional(v.string())'
    case 'number':
      return 'v.optional(v.number())'
    case 'select':
      return selectValidator(field.options ?? [])
    default:
      return 'v.optional(v.string())'
  }
}

function promotableColumns(fields: Field[]): ConvexColumn[] {
  const columns: ConvexColumn[] = []

  for (const field of fields) {
    const fieldName = promotableFieldName(field)

    if (!fieldName) {
      continue
    }

    columns.push({ name: fieldName, validator: validatorFor(field) })
  }

  return columns.sort((a, b) => a.name.localeCompare(b.name))
}

function truncateIndexes(
  indexes: ConvexIndex[],
  tableName: string,
  warnings: string[],
): ConvexIndex[] {
  if (indexes.length <= MAX_INDEXES_PER_TABLE) {
    return indexes
  }

  const dropped = indexes.slice(MAX_INDEXES_PER_TABLE).map((index) => index.name)

  warnings.push(
    `Table ${tableName} exceeds the Convex limit of ${MAX_INDEXES_PER_TABLE} indexes per table; dropped: ${dropped.join(', ')}`,
  )

  return indexes.slice(0, MAX_INDEXES_PER_TABLE)
}

export function sanitizeIdentifier(value: string): string {
  return value.replace(/\W/g, '_')
}

function collectionTable(collection: CollectionConfig, warnings: string[]): ConvexTableDef {
  const promoted = promotableColumns(collection.fields ?? [])
  const tableName = `payload_${sanitizeIdentifier(collection.slug)}`
  const indexes: ConvexIndex[] = [
    { name: 'by_payload_id', fields: ['id'] },
    ...promoted.map((column) => ({
      name: `by_${sanitizeIdentifier(column.name)}`,
      fields: [sanitizeIdentifier(column.name)].slice(0, MAX_FIELDS_PER_INDEX),
    })),
  ]

  return {
    name: tableName,
    columns: [
      { name: 'createdAt', validator: 'v.string()' },
      { name: 'data', validator: 'v.any()' },
      { name: 'id', validator: 'v.string()' },
      { name: 'updatedAt', validator: 'v.string()' },
      ...promoted,
    ],
    indexes: truncateIndexes(indexes, tableName, warnings),
  }
}

function versionsTable(collection: CollectionConfig): ConvexTableDef {
  return {
    name: `payload_${sanitizeIdentifier(collection.slug)}_v`,
    columns: [
      { name: 'autosave', validator: 'v.optional(v.boolean())' },
      { name: 'createdAt', validator: 'v.string()' },
      { name: 'data', validator: 'v.any()' },
      { name: 'id', validator: 'v.string()' },
      { name: 'latest', validator: 'v.boolean()' },
      { name: 'parent', validator: 'v.string()' },
      { name: 'updatedAt', validator: 'v.string()' },
    ],
    indexes: [
      { name: 'by_payload_id', fields: ['id'] },
      { name: 'by_parent', fields: ['parent'] },
      { name: 'by_parent_latest', fields: ['parent', 'latest'] },
    ],
  }
}

export function buildConvexTableDefinitions({
  config,
}: {
  config: Pick<Config, 'collections'>
}): SchemaGenerationResult {
  const tables: ConvexTableDef[] = []
  const warnings: string[] = []

  for (const collection of config.collections ?? []) {
    tables.push(collectionTable(collection, warnings))

    if (collection.versions) {
      tables.push(versionsTable(collection))
    }
  }

  return { tables, warnings }
}

function renderColumns(columns: ConvexColumn[]): string {
  const sorted = [...columns].sort((a, b) => a.name.localeCompare(b.name))

  return sorted.map((column) => `    ${column.name}: ${column.validator},`).join('\n')
}

function renderIndexes(indexes: ConvexIndex[]): string {
  const ordered = [...indexes].sort((a, b) => a.name.localeCompare(b.name))

  return ordered
    .map(
      (index) =>
        `    .index('${index.name}', [${index.fields.map((field) => `'${field}'`).join(', ')}])`,
    )
    .join('\n')
}

export function renderConvexSchemaSource({ tables }: { tables: ConvexTableDef[] }): string {
  const renderedTables = tables
    .map(
      (table) =>
        `  ${table.name}: defineTable({\n${renderColumns(table.columns)}\n  })\n${renderIndexes(table.indexes)},`,
    )
    .join('\n')

  return `// Generated by @payloadcms/db-convex. Merge \`payloadTables\` into your convex/schema.ts:
//   import { defineSchema } from 'convex/server'
//   import { payloadTables } from './payloadTables.js'
//   export default defineSchema({ ...appTables, ...payloadTables })
import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const payloadTables = {
${renderedTables}
}
`
}

export function generateConvexSchema({
  config,
}: {
  config: Pick<Config, 'collections'>
}): { source: string } & SchemaGenerationResult {
  const { tables, warnings } = buildConvexTableDefinitions({ config })

  return { source: renderConvexSchemaSource({ tables }), tables, warnings }
}
