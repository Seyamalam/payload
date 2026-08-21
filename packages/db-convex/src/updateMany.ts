import type { UpdateMany } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, mutationRef } from './refs.js'

export const updateMany: UpdateMany = async function updateMany(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client.mutation(mutationRef('payload/collections:updateMany'), {
    collection: args.collection,
    data: args.data,
    limit: args.limit,
    where: localizeWhere({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<Document[] | null>
}
