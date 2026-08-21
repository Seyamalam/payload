import type { DeleteOne } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, mutationRef } from './refs.js'

export const deleteOne: DeleteOne = async function deleteOne(this: ConvexAdapter, args) {
  const client = getClient(this)

  return client.mutation(mutationRef('payload/collections:deleteOne'), {
    collection: args.collection,
    where: localizeWhere({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<Document>
}
