import type { FindDistinct, PaginatedDistinctDocs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, normalizeSort, queryRef } from './refs.js'

export const findDistinct: FindDistinct = async function findDistinct(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client.query(queryRef('payload/collections:findDistinct'), {
    collection: args.collection,
    field: args.field,
    limit: args.limit,
    page: args.page,
    sort: normalizeSort(args.sort),
    where: args.where,
  }) as Promise<PaginatedDistinctDocs<Record<string, any>>>
}
