import type { DeleteMany } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const deleteMany: DeleteMany = async function deleteMany(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/collections:deleteMany'), {
    collection: args.collection,
    where: args.where,
  }).then(() => undefined)) as Promise<void>
}
