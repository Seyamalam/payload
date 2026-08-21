import type { DeleteOne } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const deleteOne: DeleteOne = async function deleteOne(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/collections:deleteOne'), {
    collection: args.collection,
    where: args.where,
  })) as Promise<Document>
}
