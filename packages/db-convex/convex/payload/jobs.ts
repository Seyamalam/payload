import { mutationGeneric } from 'convex/server'
import { v } from 'convex/values'

import { fetchStored, findStoredById, replaceStored, toView } from '../lib/db.js'
import type { MutationDb } from '../lib/db.js'
import { nowISO } from '../lib/model.js'
import { matchesWhere, sortDocs } from '../lib/where.js'
import type { PayloadDoc, Where } from '../lib/where.js'

const whereValidator = v.optional(v.any())

export const updateJobs = mutationGeneric({
  args: {
    data: v.any(),
    id: v.optional(v.string()),
    limit: v.optional(v.number()),
    sort: v.optional(v.string()),
    where: whereValidator,
  },
  handler: async (ctx, args) => {
    const db = ctx.db as unknown as MutationDb

    let matching: PayloadDoc[] = []

    if (args.id) {
      const byId = await findStoredById(db, 'payload_jobs', args.id)

      if (byId) {
        matching = [toView(byId)]
      }
    } else {
      const stored = await fetchStored(db, 'payload_jobs')
      matching = stored
        .map(toView)
        .filter((view) => matchesWhere(view, args.where as Where))
    }

    if (typeof args.limit === 'number') {
      matching = sortDocs(matching, args.sort).slice(0, args.limit)
    }

    const updated: PayloadDoc[] = []

    for (const view of matching) {
      const storedDoc = await findStoredById(db, 'payload_jobs', view.id as string)

      if (!storedDoc) {
        continue
      }

      const next = {
        ...storedDoc,
        data: { ...storedDoc.data, ...args.data },
        updatedAt: nowISO(),
      }

      await replaceStored(db, storedDoc, next)
      updated.push(toView(next))
    }

    return updated.length > 0 ? updated : null
  },
})
