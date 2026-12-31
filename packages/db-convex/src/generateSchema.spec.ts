import { describe, expect, it } from 'vitest'

import type { CollectionConfig } from 'payload'

import {
  buildConvexTableDefinitions,
  generateConvexSchema,
  MAX_INDEXES_PER_TABLE,
  renderConvexSchemaSource,
} from './generateSchema.js'

function collection(overrides: Partial<CollectionConfig>): CollectionConfig {
  return {
    fields: [],
    slug: 'posts',
    ...overrides,
  } as CollectionConfig
}

describe('buildConvexTableDefinitions', () => {
  it('should emit one table per collection with the wrapper shape', () => {
    const { tables, warnings } = buildConvexTableDefinitions({
      config: { collections: [collection({ slug: 'posts' })] },
    })

    expect(warnings).toEqual([])
    expect(tables).toHaveLength(1)

    const table = tables[0]

    expect(table.name).toBe('payload_posts')
    expect(table.columns.map((column) => column.name)).toEqual([
      'createdAt',
      'data',
      'id',
      'updatedAt',
    ])
    expect(table.indexes).toEqual([{ fields: ['id'], name: 'by_payload_id' }])
  })

  it('should emit a versions table for versioned collections', () => {
    const { tables } = buildConvexTableDefinitions({
      config: {
        collections: [collection({ slug: 'pages', versions: { drafts: true } })],
      },
    })

    expect(tables.map((table) => table.name)).toEqual(['payload_pages', 'payload_pages_v'])

    const versions = tables[1]

    expect(versions.indexes.map((index) => index.name)).toEqual([
      'by_payload_id',
      'by_parent',
      'by_parent_latest',
    ])
  })

  it('should promote top-level scalar fields as optional columns with indexes', () => {
    const { tables } = buildConvexTableDefinitions({
      config: {
        collections: [
          collection({
            fields: [
              { name: 'title', type: 'text' },
              { name: 'priority', type: 'number' },
              { name: 'published', type: 'checkbox' },
              { name: 'status', hasMany: false, options: ['draft', 'published'], type: 'select' },
            ],
            slug: 'posts',
          }),
        ],
      },
    })

    const columns = Object.fromEntries(
      tables[0].columns.map((column) => [column.name, column.validator]),
    )

    expect(columns.priority).toBe('v.optional(v.number())')
    expect(columns.published).toBe('v.optional(v.boolean())')
    expect(columns.status).toBe('v.optional(v.string())')
    expect(tables[0].indexes.map((index) => index.name)).toEqual([
      'by_payload_id',
      'by_priority',
      'by_published',
      'by_status',
      'by_title',
    ])
  })

  it('should skip localized, virtual, non-scalar and hasMany fields', () => {
    const { tables } = buildConvexTableDefinitions({
      config: {
        collections: [
          collection({
            fields: [
              { name: 'localizedTitle', localized: true, type: 'text' },
              { name: 'computed', type: 'text', virtual: true },
              { name: 'tags', hasMany: true, options: ['a'], type: 'select' },
              {
                fields: [{ name: 'nested', type: 'text' }],
                name: 'group',
                type: 'group',
              },
              { name: 'blocks', type: 'blocks', blocks: [] },
            ] as never[],
            slug: 'posts',
          }),
        ],
      },
    })

    const names = tables[0].columns.map((column) => column.name)

    expect(names).toEqual(['createdAt', 'data', 'id', 'updatedAt'])
    expect(tables[0].indexes).toHaveLength(1)
  })

  it('should sanitize slugs and field names to valid convex identifiers', () => {
    const { tables } = buildConvexTableDefinitions({
      config: {
        collections: [
          collection({
            fields: [{ name: 'sort-order', type: 'number' }],
            slug: 'my-posts',
          }),
        ],
      },
    })

    expect(tables.map((table) => table.name)).toEqual(['payload_my_posts'])
    expect(tables[0].indexes.map((index) => index.name)).toEqual(['by_payload_id', 'by_sort_order'])
  })

  it('should truncate indexes deterministically at the Convex limit and warn', () => {
    const fields = Array.from({ length: MAX_INDEXES_PER_TABLE + 5 }, (_, index) => ({
      name: `field${String(index).padStart(2, '0')}`,
      type: 'text' as const,
    }))

    const { tables, warnings } = buildConvexTableDefinitions({
      config: { collections: [collection({ fields, slug: 'wide' })] },
    })

    expect(tables[0].indexes).toHaveLength(MAX_INDEXES_PER_TABLE)
    expect(tables[0].indexes[0]).toEqual({ fields: ['id'], name: 'by_payload_id' })
    expect(warnings).toHaveLength(1)
    expect(warnings[0]).toContain('payload_wide')
  })
})

describe('renderConvexSchemaSource', () => {
  it('should render deterministic TypeScript source with sorted columns and indexes', () => {
    const { source } = generateConvexSchema({
      config: {
        collections: [
          collection({
            fields: [{ name: 'title', type: 'text' }],
            slug: 'posts',
            versions: true,
          }),
        ],
      },
    })

    expect(source).toContain("import { defineTable } from 'convex/server'")
    expect(source).toContain("import { v } from 'convex/values'")
    expect(source).toContain('export const payloadTables = {')

    const postsBlock = source.split('payload_pages')[0]

    expect(postsBlock.indexOf('createdAt')).toBeLessThan(postsBlock.indexOf('title'))
    expect(source).toContain(".index('by_payload_id', ['id'])")
    expect(source).toContain(".index('by_title', ['title'])")
    expect(source).toContain(".index('by_parent_latest', ['parent', 'latest'])")
  })
})
