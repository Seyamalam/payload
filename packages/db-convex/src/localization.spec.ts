import type { FlattenedField, Payload, Where } from 'payload'

import { describe, expect, it } from 'vitest'

import {
  collectionVersionFields,
  localizeFieldPath,
  localizeSort,
  localizeWhere,
} from './localization.js'

const localization = {
  defaultLocale: 'en',
  localeCodes: ['en', 'es'],
  locales: [
    { code: 'en', label: 'EN' },
    { code: 'es', label: 'ES' },
  ],
}

function fakePayload({
  hasLocalization = true,
}: {
  hasLocalization?: boolean
} = {}): Payload {
  return {
    config: {
      localization: hasLocalization ? localization : undefined,
    },
    db: { defaultIDType: 'text' },
  } as unknown as Payload
}

const fields = [
  { name: 'priority', type: 'number' },
  { name: 'title', type: 'text', localized: true },
  {
    flattenedFields: [{ name: 'label', type: 'text', localized: true }],
    name: 'meta',
    type: 'group',
  },
] as unknown as FlattenedField[]

describe('localizeFieldPath', () => {
  it('should append the requested locale to a localized field path', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'title',
      locale: 'es',
      payload: fakePayload(),
    })

    expect(path).toBe('title.es')
  })

  it('should leave non-localized paths unchanged', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'priority',
      locale: 'es',
      payload: fakePayload(),
    })

    expect(path).toBe('priority')
  })

  it('should translate nested localized fields inside groups', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'meta.label',
      locale: 'es',
      payload: fakePayload(),
    })

    expect(path).toBe('meta.label.es')
  })

  it('should keep an explicit locale segment in the incoming path', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'title.en',
      locale: 'es',
      payload: fakePayload(),
    })

    expect(path).toBe('title.en')
  })

  it('should fall back to the default locale when none is provided', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'title',
      payload: fakePayload(),
    })

    expect(path).toBe('title.en')
  })

  it('should return unknown paths unchanged', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'id',
      locale: 'es',
      payload: fakePayload(),
    })

    expect(path).toBe('id')
  })

  it('should be a no-op without a localization config', () => {
    const path = localizeFieldPath({
      fields,
      incomingPath: 'title',
      locale: 'es',
      payload: fakePayload({ hasLocalization: false }),
    })

    expect(path).toBe('title')
  })
})

describe('localizeWhere', () => {
  it('should rewrite localized leaf paths and keep operators intact', () => {
    const where = localizeWhere({
      fields,
      locale: 'es',
      payload: fakePayload(),
      where: {
        and: [{ priority: { greater_than: 5 } }],
        or: [{ title: { equals: 'hola' } }, { id: { not_equals: 'abc' } }],
      } as Where,
    })

    expect(where).toEqual({
      and: [{ priority: { greater_than: 5 } }],
      or: [{ 'title.es': { equals: 'hola' } }, { id: { not_equals: 'abc' } }],
    })
  })

  it('should return the where untouched without a localization config', () => {
    const payload = fakePayload({ hasLocalization: false })
    const where: Where = { title: { equals: 'x' } }

    expect(localizeWhere({ fields, locale: 'es', payload, where })).toBe(where)
  })
})

describe('localizeSort', () => {
  it('should append the locale to a localized sort field and preserve direction', () => {
    const sort = localizeSort({
      fields,
      locale: 'es',
      payload: fakePayload(),
      sort: '-title',
    })

    expect(sort).toBe('-title.es')
  })

  it('should leave non-localized sort fields unchanged', () => {
    const sort = localizeSort({
      fields,
      locale: 'es',
      payload: fakePayload(),
      sort: ['priority'],
    })

    expect(sort).toBe('priority')
  })
})

describe('collectionVersionFields', () => {
  it('should build version fields that translate version-prefixed localized paths', () => {
    const payload = fakePayload() as Payload & {
      collections: Record<string, { config: unknown }>
    }

    payload.collections = {
      posts: {
        config: {
          fields,
          flattenedFields: fields,
          slug: 'posts',
          versions: { drafts: true },
        },
      },
    }

    const versionFields = collectionVersionFields({ payload, slug: 'posts' })

    const path = localizeFieldPath({
      fields: versionFields,
      incomingPath: 'version.title',
      locale: 'es',
      payload,
    })

    expect(path).toBe('version.title.es')
  })
})
