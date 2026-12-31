import type { FindDistinct, PaginatedDistinctDocs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeFieldPath, localizeSort, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const findDistinct: FindDistinct = async function findDistinct(this: ConvexAdapter, args) {
  const client = getClient(this)
  const fields = collectionFields({ slug: args.collection, payload: this.payload })

  return client.query(queryRef('payload/collections:findDistinct'), {
    collection: args.collection,
    field: localizeFieldPath({
      fields,
      incomingPath: args.field,
      locale: args.locale,
      payload: this.payload,
    }),
    limit: args.limit,
    page: args.page,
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
  }) as Promise<PaginatedDistinctDocs<Record<string, any>>>
}
