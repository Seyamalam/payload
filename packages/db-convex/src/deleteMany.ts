import type { DeleteMany } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, mutationRef } from './refs.js'

export const deleteMany: DeleteMany = async function deleteMany(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client
    .mutation(mutationRef('payload/collections:deleteMany'), {
      collection: args.collection,
      where: localizeWhere({
        fields: collectionFields({ slug: args.collection, payload: this.payload }),
        payload: this.payload,
        where: args.where,
      }),
    })
    .then(() => undefined) as Promise<void>
}
