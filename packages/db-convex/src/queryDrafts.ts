import type { PaginatedDocs, QueryDrafts, QueryDraftsArgs, TypeWithID } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionVersionFields, localizeSort, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const queryDrafts: QueryDrafts = async function queryDrafts<T = TypeWithID>(
  this: ConvexAdapter,
  args: QueryDraftsArgs,
) {
  const client = getClient(this)
  const fields = collectionVersionFields({ slug: args.collection, payload: this.payload })

  return client.query(queryRef('payload/versions:queryDrafts'), {
    collection: args.collection,
    limit: args.limit,
    locale: args.locale,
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
  }) as Promise<PaginatedDocs<T>>
}
