import type { Find, FindArgs, PaginatedDocs, TypeWithID } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeSort, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const find: Find = async function find<T = TypeWithID>(this: ConvexAdapter, args: FindArgs) {
  const client = getClient(this)

  return client.query(queryRef('payload/collections:find'), {
    collection: args.collection,
    limit: args.limit,
    page: args.page ?? args.skip,
    pagination: args.pagination,
    sort: localizeSort({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      sort: args.sort,
    }),
    where: localizeWhere({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<PaginatedDocs<T>>
}
