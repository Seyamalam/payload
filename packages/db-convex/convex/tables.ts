import { defineTable } from 'convex/server'
import { v } from 'convex/values'

export const payloadTables = {
  payload_files: defineTable({
    contentType: v.optional(v.string()),
    filename: v.string(),
    filesize: v.optional(v.number()),
    key: v.string(),
    storageId: v.string(),
  }).index('by_key', ['key']),
  payload_global_versions: defineTable({
    autosave: v.optional(v.boolean()),
    createdAt: v.string(),
    data: v.any(),
    id: v.string(),
    latest: v.boolean(),
    parent: v.string(),
    updatedAt: v.string(),
  })
    .index('by_parent', ['parent'])
    .index('by_parent_latest', ['parent', 'latest']),
  payload_globals: defineTable({
    createdAt: v.string(),
    data: v.any(),
    id: v.string(),
    slug: v.string(),
    updatedAt: v.string(),
  }).index('by_slug', ['slug']),
  payload_jobs: defineTable({
    createdAt: v.string(),
    data: v.any(),
    id: v.string(),
    updatedAt: v.string(),
  }).index('by_payload_id', ['id']),
  payload_kv: defineTable({
    key: v.string(),
    value: v.string(),
  }).index('by_key', ['key']),
}
