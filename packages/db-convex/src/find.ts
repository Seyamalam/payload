import type { Find, FindArgs, PaginatedDocs, TypeWithID } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, normalizeSort, queryRef } from './refs.js'

export const find: Find = async function find<T = TypeWithID>(this: ConvexAdapter, args: FindArgs) {
  const client = getClient(this)

  return (client.query(queryRef('payload/collections:find'), {
    collection: args.collection,
    limit: args.limit,
    page: args.page ?? args.skip,
    pagination: args.pagination,
    sort: normalizeSort(args.sort),
    where: args.where,
  })) as Promise<PaginatedDocs<T>>
}
