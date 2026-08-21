import type { CountVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, queryRef } from './refs.js'

export const countVersions: CountVersions = async function countVersions(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.query(queryRef('payload/versions:countVersions'), {
    collectionSlug: args.collection,
    where: args.where,
  })) as Promise<{ totalDocs: number }>
}
