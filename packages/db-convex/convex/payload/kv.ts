import { mutationGeneric, queryGeneric } from 'convex/server'
import { v } from 'convex/values'

const PREFIX_END = '\uf8ff'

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
    if (!args.prefix) {
      const docs = await ctx.db.query('payload_kv').take(10_000)
      return docs.map((doc) => doc.key)
    }

    const docs = await ctx.db
      .query('payload_kv')
      .withIndex('by_key', (q) =>
        q.gte('key', args.prefix).lt('key', `${args.prefix}${PREFIX_END}`),
      )
      .take(10_000)

    return docs.map((doc) => doc.key)
  },
})

export const clear = mutationGeneric({
  args: {},
  handler: async (ctx) => {
    const docs = await ctx.db.query('payload_kv').take(16_000)

    for (const doc of docs) {
      await ctx.db.delete(doc._id)
    }
  },
})
