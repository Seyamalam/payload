import { mutationGeneric, queryGeneric } from 'convex/server'
import { v } from 'convex/values'

import { deleteStoredDoc, fetchStored, findStoredById, replaceStored, toView } from '../lib/db.js'
import type { DocBody, MutationDb, StoredDoc } from '../lib/db.js'
import { collectionTableName, generateId, nowISO } from '../lib/model.js'
import { matchesWhere, sortDocs } from '../lib/where.js'
import type { PayloadDoc, Where } from '../lib/where.js'

const whereValidator = v.optional(v.any())

function resolveTimestamps(
  data: PayloadDoc,
  explicit?: { createdAt?: string; updatedAt?: string },
) {
  return {
    createdAt: explicit?.createdAt ?? (data.createdAt as string | undefined) ?? nowISO(),
    updatedAt: explicit?.updatedAt ?? (data.updatedAt as string | undefined) ?? nowISO(),
  }
}

export const create = mutationGeneric({
  args: {
    collection: v.string(),
    data: v.any(),
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const id = (args.data.id as string | undefined) ?? generateId()
    const timestamps = resolveTimestamps(args.data)

    await db.insert(collectionTableName(args.collection), {
      createdAt: timestamps.createdAt,
      data: args.data,
      id,
      updatedAt: timestamps.updatedAt,
    })

    return { ...args.data, ...timestamps, id }
  },
})

export const findOne = queryGeneric({
  args: {
    collection: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))
    const views = stored.map(toView)

    return views.find((view) => matchesWhere(view, args.where as Where)) ?? null
  },
})

export const find = queryGeneric({
  args: {
    collection: v.string(),
    limit: v.optional(v.number()),
    page: v.optional(v.number()),
    pagination: v.optional(v.boolean()),
    sort: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))
    const views = stored.map(toView)
    const filtered = views.filter((view) => matchesWhere(view, args.where as Where))
    const sorted = sortDocs(filtered, args.sort)

    const totalDocs = sorted.length
    const limit = args.limit ?? 10

    if (args.pagination === false) {
      const startIndex = ((args.page ?? 1) - 1) * limit

      return {
        docs: sorted.slice(startIndex, startIndex + limit),
        hasNextPage: false,
        hasPrevPage: false,
        nextPage: null,
        page: args.page ?? 1,
        pagingCounter: startIndex + 1,
        prevPage: null,
        totalDocs,
        totalPages: 1,
      }
    }

    const totalPages = Math.ceil(totalDocs / limit) || 1
    const page = Math.max(1, Math.min(args.page ?? 1, totalPages))
    const startIndex = (page - 1) * limit
    const hasPrevPage = page > 1
    const hasNextPage = page < totalPages

    return {
      docs: sorted.slice(startIndex, startIndex + limit),
      hasNextPage,
      hasPrevPage,
      nextPage: hasNextPage ? page + 1 : null,
      page,
      pagingCounter: startIndex + 1,
      prevPage: hasPrevPage ? page - 1 : null,
      totalDocs,
      totalPages,
    }
  },
})

async function locateOne(
  db: MutationDb,
  table: string,
  id: string | undefined,
  where: Where | undefined,
): Promise<StoredDoc | undefined> {
  if (id) {
    const byId = await findStoredById(db, table, id)

    if (byId) {
      return byId
    }
  }

  const stored = await fetchStored(db, table)

  return stored.find((doc) => matchesWhere(toView(doc), where))
}

export const updateOne = mutationGeneric({
  args: {
    collection: v.string(),
    data: v.any(),
    id: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const table = collectionTableName(args.collection)
    const target = await locateOne(db, table, args.id, args.where as Where)

    if (!target) {
      throw new Error(`Document not found in ${args.collection}`)
    }

    const updatedAt = (args.data.updatedAt as string | undefined) ?? nowISO()
    const updated: DocBody = {
      createdAt: target.createdAt,
      data: { ...target.data, ...args.data },
      id: target.id,
      updatedAt,
    }

    await replaceStored(db, target, updated)

    return toView(updated)
  },
})

export const updateMany = mutationGeneric({
  args: {
    collection: v.string(),
    data: v.any(),
    limit: v.optional(v.number()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))
    let matching = stored.filter((doc) => matchesWhere(toView(doc), args.where as Where))

    if (typeof args.limit === 'number') {
      matching = matching.slice(0, args.limit)
    }

    const updated: PayloadDoc[] = []

    for (const doc of matching) {
      const next: DocBody = {
        createdAt: doc.createdAt,
        data: { ...doc.data, ...args.data },
        id: doc.id,
        updatedAt: (args.data.updatedAt as string | undefined) ?? nowISO(),
      }

      await replaceStored(db, doc, next)
      updated.push(toView(next))
    }

    return updated
  },
})

export const upsert = mutationGeneric({
  args: {
    collection: v.string(),
    data: v.any(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const table = collectionTableName(args.collection)
    const existing = await locateOne(db, table, undefined, args.where as Where)

    if (existing) {
      const updatedAt = (args.data.updatedAt as string | undefined) ?? nowISO()
      const updated: DocBody = {
        createdAt: existing.createdAt,
        data: { ...existing.data, ...args.data },
        id: existing.id,
        updatedAt,
      }

      await replaceStored(db, existing, updated)

      return toView(updated)
    }

    const id = (args.data.id as string | undefined) ?? generateId()
    const timestamps = resolveTimestamps(args.data)

    await db.insert(table, {
      createdAt: timestamps.createdAt,
      data: args.data,
      id,
      updatedAt: timestamps.updatedAt,
    })

    return { ...args.data, ...timestamps, id }
  },
})

export const deleteOne = mutationGeneric({
  args: {
    collection: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))
    const target = stored.find((doc) => matchesWhere(toView(doc), args.where as Where))

    if (!target) {
      throw new Error(`Document not found in ${args.collection}`)
    }

    await deleteStoredDoc(db, target)

    return toView(target)
  },
})

export const deleteMany = mutationGeneric({
  args: {
    collection: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))
    const matching = stored.filter((doc) => matchesWhere(toView(doc), args.where as Where))

    for (const doc of matching) {
      await deleteStoredDoc(db, doc)
    }
  },
})

export const count = queryGeneric({
  args: {
    collection: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))

    return {
      totalDocs: stored.filter((doc) => matchesWhere(toView(doc), args.where as Where)).length,
    }
  },
})

export const findDistinct = queryGeneric({
  args: {
    collection: v.string(),
    field: v.string(),
    limit: v.optional(v.number()),
    page: v.optional(v.number()),
    sort: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, collectionTableName(args.collection))
    const filtered = stored.map(toView).filter((view) => matchesWhere(view, args.where as Where))

    const seen = new Set<string>()
    const values: unknown[] = []

    for (const view of filtered) {
      const raw = args.field.split('.').reduce<unknown>((acc, segment) => {
        if (acc && typeof acc === 'object' && segment in (acc as PayloadDoc)) {
          return (acc as PayloadDoc)[segment]
        }

        return undefined
      }, view)

      const key = JSON.stringify(raw)

      if (!seen.has(key)) {
        seen.add(key)
        values.push(raw)
      }
    }

    const totalDocs = values.length
    const limit = args.limit ?? 10
    const totalPages = Math.ceil(totalDocs / limit) || 1
    const page = Math.max(1, Math.min(args.page ?? 1, totalPages))
    const start = (page - 1) * limit

    return {
      nextPage: page < totalPages ? page + 1 : null,
      page,
      prevPage: page > 1 ? page - 1 : null,
      totalDocs,
      totalPages,
      values: values.slice(start, start + limit),
    }
  },
})
