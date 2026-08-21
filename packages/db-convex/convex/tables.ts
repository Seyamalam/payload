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
  payload_kv: defineTable({
    key: v.string(),
    value: v.string(),
  }).index('by_key', ['key']),
}
