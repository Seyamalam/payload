import type { Create } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const create: Create = async function create(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/collections:create'), {
    collection: args.collection,
    data: args.data,
  })) as Promise<Document>
}
