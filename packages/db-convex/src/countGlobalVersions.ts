import type { CountGlobalVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, queryRef } from './refs.js'

export const countGlobalVersions: CountGlobalVersions = async function countGlobalVersions(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.query(queryRef('payload/versions:countGlobalVersions'), {
    global: args.global,
    where: args.where,
  })) as Promise<{ totalDocs: number }>
}
