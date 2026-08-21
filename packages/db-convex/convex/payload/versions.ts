import { mutationGeneric, queryGeneric } from 'convex/server'
import { v } from 'convex/values'

import { deleteStoredDoc, fetchStored, findStoredById, replaceStored, toView } from '../lib/db.js'
import type { DocBody, MutationDb } from '../lib/db.js'
import { generateId, nowISO, versionsTableName } from '../lib/model.js'
import { matchesWhere, sortDocs } from '../lib/where.js'
import type { PayloadDoc, Where } from '../lib/where.js'

const whereValidator = v.optional(v.any())

type StoredVersion = DocBody & {
  _id: unknown
  autosave?: boolean
  latest?: boolean
  parent: string
}

function versionView(stored: StoredVersion): PayloadDoc {
  return {
    ...stored.data,
    autosave: stored.autosave,
    createdAt: stored.createdAt,
    id: stored.parent,
    latest: stored.latest,
    parent: stored.parent,
    updatedAt: stored.updatedAt,
  }
}

function versionWrapper(stored: StoredVersion): PayloadDoc {
  return {
    autosave: stored.autosave,
    createdAt: stored.createdAt,
    id: stored.id,
    latest: stored.latest,
    parent: stored.parent,
    updatedAt: stored.updatedAt,
    version: stored.data,
  }
}

function paginate(
  docs: PayloadDoc[],
  limit: number | undefined,
  page: number | undefined,
  paginationDisabled: boolean | undefined,
): PayloadDoc {
  const totalDocs = docs.length
  const size = limit ?? 10

  if (paginationDisabled) {
    const startIndex = ((page ?? 1) - 1) * size

    return {
      docs: docs.slice(startIndex, startIndex + size),
      hasNextPage: false,
      hasPrevPage: false,
      nextPage: null,
      page: page ?? 1,
      pagingCounter: startIndex + 1,
      prevPage: null,
      totalDocs,
      totalPages: 1,
    }
  }

  const totalPages = Math.ceil(totalDocs / size) || 1
  const currentPage = Math.max(1, Math.min(page ?? 1, totalPages))
  const startIndex = (currentPage - 1) * size
  const hasPrevPage = currentPage > 1
  const hasNextPage = currentPage < totalPages

  return {
    docs: docs.slice(startIndex, startIndex + size),
    hasNextPage,
    hasPrevPage,
    nextPage: hasNextPage ? currentPage + 1 : null,
    page: currentPage,
    pagingCounter: startIndex + 1,
    prevPage: hasPrevPage ? currentPage - 1 : null,
    totalDocs,
    totalPages,
  }
}

async function demotePreviousLatest(db: MutationDb, table: string, parent: string): Promise<void> {
  const existing = await fetchStored(db, table)

  for (const doc of existing) {
    const version = doc as unknown as StoredVersion

    if (version.parent === parent && version.latest) {
      await replaceStored(db, doc, {
        ...doc,
        latest: false,
      } as typeof doc)
    }
  }
}

export const createVersion = mutationGeneric({
  args: {
    autosave: v.optional(v.boolean()),
    collectionSlug: v.string(),
    createdAt: v.optional(v.string()),
    parent: v.string(),
    updatedAt: v.optional(v.string()),
    versionData: v.any(),
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const table = versionsTableName(args.collectionSlug)

    await demotePreviousLatest(db, table, args.parent)

    const vid = generateId()
    const timestamps = {
      createdAt: args.createdAt ?? nowISO(),
      updatedAt: args.updatedAt ?? nowISO(),
    }

    await db.insert(table, {
      autosave: args.autosave ?? false,
      createdAt: timestamps.createdAt,
      data: args.versionData,
      id: vid,
      latest: true,
      parent: args.parent,
      updatedAt: timestamps.updatedAt,
    })

    return {
      autosave: args.autosave ?? false,
      createdAt: timestamps.createdAt,
      id: vid,
      latest: true,
      parent: args.parent,
      updatedAt: timestamps.updatedAt,
      version: args.versionData,
    }
  },
})

export const findVersions = queryGeneric({
  args: {
    collectionSlug: v.string(),
    limit: v.optional(v.number()),
    page: v.optional(v.number()),
    pagination: v.optional(v.boolean()),
    sort: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, versionsTableName(args.collectionSlug))
    const views = stored.map((doc) => versionWrapper(doc as unknown as StoredVersion))
    const filtered = views.filter((view) => matchesWhere(view, args.where as Where))

    return paginate(sortDocs(filtered, args.sort), args.limit, args.page, args.pagination === false)
  },
})

export const countVersions = queryGeneric({
  args: {
    collectionSlug: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, versionsTableName(args.collectionSlug))

    return {
      totalDocs: stored.filter((doc) =>
        matchesWhere(versionWrapper(doc as never), args.where as Where),
      ).length,
    }
  },
})

export const updateVersion = mutationGeneric({
  args: {
    collectionSlug: v.string(),
    id: v.optional(v.string()),
    versionData: v.any(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const table = versionsTableName(args.collectionSlug)

    let target: StoredVersion | undefined

    if (args.id) {
      target = (await findStoredById(db, table, args.id)) as unknown as StoredVersion | undefined
    }

    if (!target) {
      const stored = await fetchStored(db, table)

      target = stored.find((doc) =>
        matchesWhere(versionWrapper(doc as unknown as StoredVersion), args.where as Where),
      ) as unknown as StoredVersion | undefined
    }

    if (!target) {
      throw new Error(`Version not found in ${args.collectionSlug}`)
    }

    const updated: DocBody & { latest?: boolean; parent: string } = {
      ...target,
      data: { ...target.data, ...args.versionData },
      id: target.id,
      parent: target.parent,
      updatedAt: nowISO(),
    }

    await replaceStored(db, target, updated)

    return versionWrapper(updated as unknown as StoredVersion)
  },
})

export const deleteVersions = mutationGeneric({
  args: {
    collectionSlug: v.optional(v.string()),
    globalSlug: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb

    if (!args.collectionSlug && !args.globalSlug) {
      throw new Error('deleteVersions requires collectionSlug or globalSlug')
    }

    const table = args.collectionSlug
      ? versionsTableName(args.collectionSlug)
      : 'payload_global_versions'

    const where = args.globalSlug
      ? ({ and: [args.where ?? {}, { parent: { equals: args.globalSlug } }] } as Where)
      : (args.where as Where)

    const stored = await fetchStored(db, table)
    const matching = stored.filter((doc) =>
      matchesWhere(versionWrapper(doc as unknown as StoredVersion), where),
    )

    for (const doc of matching) {
      await deleteStoredDoc(db, doc)
    }
  },
})

export const queryDrafts = queryGeneric({
  args: {
    collection: v.string(),
    limit: v.optional(v.number()),
    locale: v.optional(v.string()),
    page: v.optional(v.number()),
    pagination: v.optional(v.boolean()),
    sort: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, versionsTableName(args.collection))
    const latestViews = stored
      .filter((doc) => Boolean((doc as unknown as StoredVersion).latest))
      .map((doc) => versionView(doc as unknown as StoredVersion))
    const filtered = latestViews.filter((view) => matchesWhere(view, args.where as Where))

    return paginate(sortDocs(filtered, args.sort), args.limit, args.page, args.pagination === false)
  },
})

export const createGlobalVersion = mutationGeneric({
  args: {
    autosave: v.optional(v.boolean()),
    createdAt: v.optional(v.string()),
    globalSlug: v.string(),
    updatedAt: v.optional(v.string()),
    versionData: v.any(),
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const table = 'payload_global_versions'

    await demotePreviousLatest(db, table, args.globalSlug)

    const vid = generateId()
    const timestamps = {
      createdAt: args.createdAt ?? nowISO(),
      updatedAt: args.updatedAt ?? nowISO(),
    }

    await db.insert(table, {
      autosave: args.autosave ?? false,
      createdAt: timestamps.createdAt,
      data: args.versionData,
      id: vid,
      latest: true,
      parent: args.globalSlug,
      updatedAt: timestamps.updatedAt,
    })

    return {
      autosave: args.autosave ?? false,
      createdAt: timestamps.createdAt,
      id: vid,
      latest: true,
      updatedAt: timestamps.updatedAt,
      version: args.versionData,
    }
  },
})

export const findGlobalVersions = queryGeneric({
  args: {
    global: v.string(),
    limit: v.optional(v.number()),
    page: v.optional(v.number()),
    pagination: v.optional(v.boolean()),
    sort: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, 'payload_global_versions')
    const views = stored
      .map((doc) => versionWrapper(doc as unknown as StoredVersion))
      .filter((view) => view.parent === args.global)
    const filtered = views.filter((view) => matchesWhere(view, args.where as Where))

    return paginate(sortDocs(filtered, args.sort), args.limit, args.page, args.pagination === false)
  },
})

export const countGlobalVersions = queryGeneric({
  args: {
    global: v.string(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const stored = await fetchStored(ctx.db, 'payload_global_versions')

    return {
      totalDocs: stored.filter(
        (doc) =>
          (doc as unknown as StoredVersion).parent === args.global &&
          matchesWhere(versionWrapper(doc as unknown as StoredVersion), args.where as Where),
      ).length,
    }
  },
})

export const updateGlobalVersion = mutationGeneric({
  args: {
    global: v.string(),
    id: v.optional(v.string()),
    versionData: v.any(),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb
    const table = 'payload_global_versions'

    let target: StoredVersion | undefined

    if (args.id) {
      target = (await findStoredById(db, table, args.id)) as unknown as StoredVersion | undefined
    }

    if (!target) {
      const stored = await fetchStored(db, table)

      target = stored.find((doc) =>
        matchesWhere(versionWrapper(doc as unknown as StoredVersion), args.where as Where),
      ) as unknown as StoredVersion | undefined
    }

    if (!target) {
      throw new Error(`Version not found in ${args.global}`)
    }

    const updated = {
      ...target,
      data: { ...target.data, ...args.versionData },
      id: target.id,
      parent: target.parent,
      updatedAt: nowISO(),
    }

    await replaceStored(db, target, updated)

    return versionWrapper(updated as unknown as StoredVersion)
  },
})
