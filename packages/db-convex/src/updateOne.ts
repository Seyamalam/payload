import type { UpdateOne } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, mutationRef } from './refs.js'

export const updateOne: UpdateOne = async function updateOne(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client.mutation(mutationRef('payload/collections:updateOne'), {
    id: args.id,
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
