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

let payload: Payload

async function getTestPayload(): Promise<Payload> {
  if (payload) {
    return payload
  }

  const config = await buildConfig({
    admin: { disable: true },
    collections: [testsCollection],
    db: convexAdapter({ url: CONVEX_URL }),
    graphQL: { disable: true },
    secret: 'convex-integration-test-secret',
    typescript: { autoGenerate: false },
  })

  payload = await getPayload({ config })

  return payload
}

describe.skipIf(!CONVEX_URL)('db-convex integration', () => {
  const createdIDs: string[] = []

  afterEach(async () => {
    const instance = await getTestPayload()

    for (const id of createdIDs) {
      await instance.delete({ collection: testsSlug, id })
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
    createdIDs.push(created.id)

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

    createdIDs.push(low.id, high.id)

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

    createdIDs.push(created.id)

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

    createdIDs.push(created.id)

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
})
