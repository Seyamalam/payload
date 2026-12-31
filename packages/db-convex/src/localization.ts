import type { FlattenedField, Payload, Sort, Where } from 'payload'

import { buildVersionCollectionFields, buildVersionGlobalFields, getLocalizedPaths } from 'payload'

type LocalizeArgs = {
  fields?: FlattenedField[]
  locale?: string
  payload: Payload
}

function resolveLocale({ locale, payload }: Omit<LocalizeArgs, 'fields'>): string | undefined {
  const localization = payload.config.localization

  if (!localization) {
    return undefined
  }

  if (locale && locale !== 'all') {
    return locale
  }

  return localization.defaultLocale
}

export function localizeFieldPath({
  fields,
  incomingPath,
  locale,
  payload,
}: { incomingPath: string } & LocalizeArgs): string {
  const effectiveLocale = resolveLocale({ locale, payload })

  if (!effectiveLocale) {
    return incomingPath
  }

  try {
    const [pathToQuery] = getLocalizedPaths({
      fields: fields ?? [],
      incomingPath,
      locale: effectiveLocale,
      parentIsLocalized: false,
      payload,
    })

    if (pathToQuery?.path && !pathToQuery.invalid) {
      return pathToQuery.path
    }
  } catch {
    return incomingPath
  }

  return incomingPath
}

export function localizeWhere({
  fields,
  locale,
  payload,
  where,
}: { where: undefined | Where } & LocalizeArgs): undefined | Where {
  if (!where) {
    return where
  }

  const walk = (condition: Where): Where => {
    const result: Where = {}

    for (const [key, value] of Object.entries(condition)) {
      const lowerKey = key.toLowerCase()

      if ((lowerKey === 'and' || lowerKey === 'or') && Array.isArray(value)) {
        result[key] = value.map(walk)

        continue
      }

      result[localizeFieldPath({ fields, incomingPath: key, locale, payload })] = value
    }

    return result
  }

  if (!payload.config.localization) {
    return where
  }

  return walk(where)
}

export function localizeSort({
  fields,
  locale,
  payload,
  sort,
}: { sort?: Sort } & LocalizeArgs): string | undefined {
  const normalized = Array.isArray(sort) ? sort[0] : sort

  if (!normalized || !payload.config.localization) {
    return normalized
  }

  const descending = normalized.startsWith('-')
  const path = descending ? normalized.slice(1) : normalized
  const localizedPath = localizeFieldPath({ fields, incomingPath: path, locale, payload })

  return descending ? `-${localizedPath}` : localizedPath
}

export function collectionFields({
  slug,
  payload,
}: {
  payload: Payload
  slug: string
}): FlattenedField[] | undefined {
  return payload.collections[slug]?.config.flattenedFields
}

export function globalFields({
  slug,
  payload,
}: {
  payload: Payload
  slug?: string
}): FlattenedField[] | undefined {
  if (!slug) {
    return undefined
  }

  return (
    payload.globals as unknown as Record<string, { config: { flattenedFields: FlattenedField[] } }>
  )[slug]?.config.flattenedFields
}

export function collectionVersionFields({
  slug,
  payload,
}: {
  payload: Payload
  slug: string
}): FlattenedField[] | undefined {
  const collection = payload.collections[slug]?.config

  if (!collection) {
    return undefined
  }

  return buildVersionCollectionFields(payload.config, collection, true)
}

export function globalVersionFields({
  slug,
  payload,
}: {
  payload: Payload
  slug?: string
}): FlattenedField[] | undefined {
  if (!slug) {
    return undefined
  }

  const globals = payload.globals as unknown as Record<
    string,
    { config: Parameters<typeof buildVersionGlobalFields>[1] }
  >
  const global = globals[slug]?.config

  if (!global) {
    return undefined
  }

  return buildVersionGlobalFields(payload.config, global, true)
}
