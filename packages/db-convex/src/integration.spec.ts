import type { CollectionConfig } from 'payload'
import type { Payload } from 'payload'

import { buildConfig, getPayload } from 'payload'
import { afterAll, afterEach, describe, expect, it } from 'vitest'

import { convexAdapter } from './index.js'

/**
 * Prerequisites (skipped automatically when CONVEX_URL is unset):
 * 1. A running Convex deployment (self-hosted backend or `npx convex dev`).
 * 2. The functions in packages/db-convex/convex/ pushed to that deployment,
 *    together with generated tables for the collections below:
 *      npx convex dev --once  # from an app whose schema merges payloadTables
 *      # plus generateConvexSchema({ config }) output for payload_integration_tests(_v)
 */

const CONVEX_URL = process.env.CONVEX_URL

const testsSlug = 'integration-tests'

const testsCollection: CollectionConfig = {
  fields: [
    { name: 'title', type: 'text' },
    { name: 'priority', type: 'number' },
  ],
  slug: testsSlug,
  versions: { drafts: true },
}

const localizedSlug = 'localized-tests'

const localizedCollection: CollectionConfig = {
  fields: [
    { name: 'title', type: 'text', localized: true },
    { name: 'priority', type: 'number' },
  ],
  slug: localizedSlug,
  versions: { drafts: true },
}

let payload: Payload

async function getTestPayload(): Promise<Payload> {
  if (payload) {
    return payload
  }

  const config = await buildConfig({
    admin: { disable: true },
    collections: [testsCollection, localizedCollection],
    db: convexAdapter({ url: CONVEX_URL }),
    graphQL: { disable: true },
    localization: {
      defaultLocale: 'en',
      locales: [
        { code: 'en', label: 'EN' },
        { code: 'es', label: 'ES' },
      ],
    },
    secret: 'convex-integration-test-secret',
    typescript: { autoGenerate: false },
  })

  payload = await getPayload({ config })

  return payload
}

describe.skipIf(!CONVEX_URL)('db-convex integration', () => {
  const createdIDs: { collection: string; id: string }[] = []

  afterEach(async () => {
    const instance = await getTestPayload()

    for (const { collection, id } of createdIDs) {
      await instance.delete({ collection, id })
    }

    createdIDs.length = 0
  })

  afterAll(async () => {
    if (payload) {
      await payload.db.destroy()
    }
  })

  it('should create and find a document', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: testsSlug,
      data: { priority: 1, title: 'hello' },
    })

    expect(typeof created.id).toBe('string')
    createdIDs.push({ collection: testsSlug, id: created.id })

    const found = await instance.findByID({ collection: testsSlug, id: created.id })

    expect(found.title).toBe('hello')
    expect(found.priority).toBe(1)
  })

  it('should filter documents with where clauses', async () => {
    const instance = await getTestPayload()

    const low = await instance.create({
      collection: testsSlug,
      data: { priority: 1, title: 'low' },
    })

    const high = await instance.create({
      collection: testsSlug,
      data: { priority: 9, title: 'high' },
    })

    createdIDs.push({ collection: testsSlug, id: low.id }, { collection: testsSlug, id: high.id })

    const result = await instance.find({
      collection: testsSlug,
      where: { priority: { greater_than: 5 } },
    })

    expect(result.totalDocs).toBe(1)
    expect(result.docs[0]?.id).toBe(high.id)
  })

  it('should update documents', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: testsSlug,
      data: { title: 'before' },
    })

    createdIDs.push({ collection: testsSlug, id: created.id })

    const updated = await instance.update({
      collection: testsSlug,
      data: { title: 'after' },
      id: created.id,
    })

    expect(updated.title).toBe('after')
    expect(updated.createdAt).toBe(created.createdAt)
  })

  it('should create versions and query drafts', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: testsSlug,
      data: { title: 'v1' },
    })

    createdIDs.push({ collection: testsSlug, id: created.id })

    const versionsAfterCreate = await instance.db.findVersions({
      collection: testsSlug,
      where: { parent: { equals: created.id } },
    })

    expect(versionsAfterCreate.totalDocs).toBeGreaterThanOrEqual(1)

    await instance.update({
      collection: testsSlug,
      data: { title: 'v2-draft' },
      draft: true,
      id: created.id,
    })

    const published = await instance.findByID({ collection: testsSlug, id: created.id })

    expect(published.title).toBe('v1')

    const drafts = await instance.db.findVersions({
      collection: testsSlug,
      where: { parent: { equals: created.id } },
    })

    expect(drafts.totalDocs).toBeGreaterThanOrEqual(2)
    expect(drafts.docs.at(-1)?.version.title).toBe('v2-draft')
  })

  it('should delete documents', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: testsSlug,
      data: { title: 'doomed' },
    })

    await instance.delete({ collection: testsSlug, id: created.id })

    await expect(instance.findByID({ collection: testsSlug, id: created.id })).rejects.toThrow()
  })

  it('should store and resolve localized fields per locale without clobbering', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: localizedSlug,
      data: { priority: 1, title: 'hello-en' },
      locale: 'en',
    })

    createdIDs.push({ collection: localizedSlug, id: created.id })

    await instance.update({
      collection: localizedSlug,
      data: { title: 'hola-es' },
      id: created.id,
      locale: 'es',
    })

    const enDoc = await instance.findByID({
      collection: localizedSlug,
      id: created.id,
      locale: 'en',
    })

    const esDoc = await instance.findByID({
      collection: localizedSlug,
      id: created.id,
      locale: 'es',
    })

    expect(enDoc.title).toBe('hello-en')
    expect(esDoc.title).toBe('hola-es')

    const found = await instance.find({
      collection: localizedSlug,
      locale: 'es',
      where: { title: { equals: 'hola-es' } },
    })

    expect(found.totalDocs).toBe(1)
    expect(found.docs[0]?.id).toBe(created.id)

    const notFound = await instance.find({
      collection: localizedSlug,
      locale: 'es',
      where: { title: { equals: 'hello-en' } },
    })

    expect(notFound.totalDocs).toBe(0)
  })

  it('should fall back to the requested fallbackLocale for missing values', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: localizedSlug,
      data: { title: 'only-en' },
      locale: 'en',
    })

    createdIDs.push({ collection: localizedSlug, id: created.id })

    const esDoc = await instance.findByID({
      collection: localizedSlug,
      fallbackLocale: 'en',
      id: created.id,
      locale: 'es',
    })

    expect(esDoc.title).toBe('only-en')

    const noFallback = await instance.findByID({
      collection: localizedSlug,
      fallbackLocale: 'none',
      id: created.id,
      locale: 'es',
    })

    expect(noFallback.title).toBeUndefined()
  })

  it('should query drafts against localized version fields', async () => {
    const instance = await getTestPayload()

    const created = await instance.create({
      collection: localizedSlug,
      data: { title: 'v1-en' },
      locale: 'en',
    })

    createdIDs.push({ collection: localizedSlug, id: created.id })

    await instance.update({
      collection: localizedSlug,
      data: { title: 'draft-es' },
      draft: true,
      id: created.id,
      locale: 'es',
    })

    const drafts = await instance.db.queryDrafts({
      collection: localizedSlug,
      locale: 'es',
      where: { 'version.title': { equals: 'draft-es' } },
    })

    expect(drafts.totalDocs).toBe(1)
    expect(drafts.docs[0]?.id).toBe(created.id)

    const draftsOtherLocale = await instance.db.queryDrafts({
      collection: localizedSlug,
      locale: 'es',
      where: { 'version.title': { equals: 'v1-en' } },
    })

    expect(draftsOtherLocale.totalDocs).toBe(0)
  })
})
