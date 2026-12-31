import { mutationGeneric, queryGeneric } from 'convex/server'
import { v } from 'convex/values'

export const generateUploadUrl = mutationGeneric({
  args: {},
  handler: async (ctx) => {
    const uploadUrl = await ctx.storage.generateUploadUrl()

    return { uploadUrl }
  },
})

export const recordUpload = mutationGeneric({
  args: {
    contentType: v.optional(v.string()),
    filename: v.string(),
    filesize: v.optional(v.number()),
    key: v.string(),
    storageId: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('payload_files')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    if (existing) {
      await ctx.storage.delete(existing.storageId)
      await ctx.db.patch(existing._id, {
        contentType: args.contentType,
        filename: args.filename,
        filesize: args.filesize,
        storageId: args.storageId,
      })

      return existing._id
    }

    return ctx.db.insert('payload_files', {
      contentType: args.contentType,
      filename: args.filename,
      filesize: args.filesize,
      key: args.key,
      storageId: args.storageId,
    })
  },
})

export const deleteByKey = mutationGeneric({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('payload_files')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    if (existing) {
      await ctx.storage.delete(existing.storageId)
      await ctx.db.delete(existing._id)
    }
  },
})

export const getUrlByKey = queryGeneric({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const doc = await ctx.db
      .query('payload_files')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    if (!doc) {
      return null
    }

    const url = await ctx.storage.getUrl(doc.storageId)

    if (!url) {
      return null
    }

    return {
      contentType: doc.contentType,
      etag: doc.storageId,
      size: doc.filesize,
      url,
    }
  },
})
