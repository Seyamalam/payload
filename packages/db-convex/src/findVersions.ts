import type { FindVersions, FindVersionsArgs, JsonObject, PaginatedDocs, TypeWithVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, normalizeSort, queryRef } from './refs.js'

export const findVersions: FindVersions = async function findVersions<T = JsonObject>(this: ConvexAdapter, args: FindVersionsArgs) {
  const client = getClient(this)

  return (client.query(queryRef('payload/versions:findVersions'), {
    collectionSlug: args.collection,
    limit: args.limit,
    page: args.page,
    pagination: args.pagination,
    sort: normalizeSort(args.sort),
    where: args.where,
  })) as Promise<PaginatedDocs<TypeWithVersion<T>>>
}
