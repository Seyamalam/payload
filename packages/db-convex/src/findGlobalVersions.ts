import type { FindGlobalVersions, FindGlobalVersionsArgs, JsonObject, PaginatedDocs, TypeWithVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, normalizeSort, queryRef } from './refs.js'

export const findGlobalVersions: FindGlobalVersions = async function findGlobalVersions<T = JsonObject>(this: ConvexAdapter, args: FindGlobalVersionsArgs) {
  const client = getClient(this)

  return (client.query(queryRef('payload/versions:findGlobalVersions'), {
    global: args.global,
    limit: args.limit,
    page: args.page,
    pagination: args.pagination,
    sort: normalizeSort(args.sort),
    where: args.where,
  })) as Promise<PaginatedDocs<TypeWithVersion<T>>>
}
