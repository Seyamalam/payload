import type { Count } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, queryRef } from './refs.js'

export const count: Count = async function count(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.query(queryRef('payload/collections:count'), {
    collection: args.collection,
    where: args.where,
  })) as Promise<{ totalDocs: number }>
}
