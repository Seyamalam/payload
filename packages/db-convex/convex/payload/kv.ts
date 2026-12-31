import { mutationGeneric, queryGeneric } from 'convex/server'
import { v } from 'convex/values'

const PREFIX_END = '\uf8ff'

const KEYS_PAGE_SIZE = 1_000
const MAX_KEYS = 100_000
const CLEAR_BATCH_SIZE = 1_000
const MAX_CLEAR_BATCHES = 16

export const get = queryGeneric({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const doc = await ctx.db
      .query('payload_kv')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    return doc ? doc.value : null
  },
})

export const has = queryGeneric({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const doc = await ctx.db
      .query('payload_kv')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    return doc !== null
  },
})

export const set = mutationGeneric({
  args: { key: v.string(), value: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('payload_kv')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    if (existing) {
      await ctx.db.patch(existing._id, { value: args.value })
    } else {
      await ctx.db.insert('payload_kv', { key: args.key, value: args.value })
    }
  },
})

export const deleteByKey = mutationGeneric({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query('payload_kv')
      .withIndex('by_key', (q) => q.eq('key', args.key))
      .unique()

    if (existing) {
      await ctx.db.delete(existing._id)
    }
  },
})

export const keys = queryGeneric({
  args: { prefix: v.string() },
  handler: async (ctx, args) => {
    const allKeys: string[] = []
    let cursor = args.prefix

    while (allKeys.length < MAX_KEYS) {
      const docs = await ctx.db
        .query('payload_kv')
        .withIndex('by_key', (q) => q.gte('key', cursor).lt('key', `${args.prefix}${PREFIX_END}`))
        .take(KEYS_PAGE_SIZE)

      if (docs.length === 0) {
        break
      }

      for (const doc of docs) {
        allKeys.push(doc.key)
      }

      if (docs.length < KEYS_PAGE_SIZE) {
        break
      }

      cursor = docs[docs.length - 1].key

      if (cursor === `${args.prefix}${PREFIX_END}`) {
        break
      }
    }

    return allKeys
  },
})

export const clear = mutationGeneric({
  args: {},
  handler: async (ctx) => {
    for (let batch = 0; batch < MAX_CLEAR_BATCHES; batch++) {
      const docs = await ctx.db.query('payload_kv').take(CLEAR_BATCH_SIZE)

      if (docs.length === 0) {
        break
      }

      for (const doc of docs) {
        await ctx.db.delete(doc._id)
      }
    }
  },
})
