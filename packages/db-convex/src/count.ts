import type { Count } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const count: Count = async function count(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client.query(queryRef('payload/collections:count'), {
    collection: args.collection,
    where: localizeWhere({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<{ totalDocs: number }>
}
