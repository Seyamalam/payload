import type {
  FindGlobalVersions,
  FindGlobalVersionsArgs,
  JsonObject,
  PaginatedDocs,
  TypeWithVersion,
} from 'payload'

import type { ConvexAdapter } from './types.js'

import { globalVersionFields, localizeSort, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const findGlobalVersions: FindGlobalVersions = async function findGlobalVersions<
  T = JsonObject,
>(this: ConvexAdapter, args: FindGlobalVersionsArgs) {
  const client = getClient(this)
  const fields = globalVersionFields({ slug: args.global, payload: this.payload })

  return client.query(queryRef('payload/versions:findGlobalVersions'), {
    global: args.global,
    limit: args.limit,
    page: args.page,
    pagination: args.pagination,
    sort: localizeSort({
      fields,
      locale: args.locale,
      payload: this.payload,
      sort: args.sort,
    }),
    where: localizeWhere({
      fields,
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<PaginatedDocs<TypeWithVersion<T>>>
}
