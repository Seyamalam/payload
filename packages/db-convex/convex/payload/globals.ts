import { mutationGeneric, queryGeneric } from 'convex/server'
import { v } from 'convex/values'

import { fetchStored, replaceStored, toView } from '../lib/db.js'
import type { DocBody, MutationDb } from '../lib/db.js'
import { generateId, nowISO } from '../lib/model.js'
import { matchesWhere, sortDocs } from '../lib/where.js'
import type { PayloadDoc, Where } from '../lib/where.js'

const whereValidator = v.optional(v.any())

type StoredGlobal = DocBody & {
  _id: unknown
  slug: string
}

function globalView(stored: StoredGlobal): PayloadDoc {
  return {
    ...stored.data,
    createdAt: stored.createdAt,
    globalType: stored.slug,
    id: stored.slug,
    updatedAt: stored.updatedAt,
  }
}

export const createGlobal = mutationGeneric({
  args: {
    data: v.any(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const stored = await fetchStored(ctx.db, 'payload_globals')
    const existing = stored.find((doc) => (doc as unknown as StoredGlobal).slug === args.slug)

    if (existing) {
      const updated: DocBody & { slug: string } = {
        ...existing,
        data: { ...existing.data, ...args.data },
        id: existing.id,
        slug: args.slug,
        updatedAt: nowISO(),
      }

      await replaceStored(db, existing, updated)

      return globalView(updated as unknown as StoredGlobal)
    }

    const id = (args.data.id as string | undefined) ?? generateId()

    await db.insert('payload_globals', {
      createdAt: nowISO(),
      data: args.data,
      id,
      slug: args.slug,
      updatedAt: nowISO(),
    })

    return { ...args.data, globalType: args.slug, id, updatedAt: nowISO() }
  },
})

export const findGlobal = queryGeneric({
  args: {
    slug: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, 'payload_globals')
    const match = stored.find((doc) => (doc as unknown as StoredGlobal).slug === args.slug)

    if (!match) {
      return null
    }

    const view = globalView(match as unknown as StoredGlobal)

    if (!matchesWhere(view, args.where as Where)) {
      return null
    }

    return view
  },
})

export const updateGlobal = mutationGeneric({
  args: {
    data: v.any(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const stored = await fetchStored(ctx.db, 'payload_globals')
    const existing = stored.find((doc) => (doc as unknown as StoredGlobal).slug === args.slug)

    if (existing) {
      const updated: DocBody & { slug: string } = {
        ...existing,
        data: { ...existing.data, ...args.data },
        id: existing.id,
        slug: args.slug,
        updatedAt: nowISO(),
      }

      await replaceStored(db, existing, updated)

      return globalView(updated as unknown as StoredGlobal)
    }

    const id = (args.data.id as string | undefined) ?? generateId()

    await db.insert('payload_globals', {
      createdAt: nowISO(),
      data: args.data,
      id,
      slug: args.slug,
      updatedAt: nowISO(),
    })

    return { ...args.data, globalType: args.slug, id, updatedAt: nowISO() }
  },
})
