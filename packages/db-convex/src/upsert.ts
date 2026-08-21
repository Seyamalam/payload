import type { Upsert } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, mutationRef } from './refs.js'

export const upsert: Upsert = async function upsert(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client.mutation(mutationRef('payload/collections:upsert'), {
    collection: args.collection,
    data: args.data,
    where: localizeWhere({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<Document>
}
