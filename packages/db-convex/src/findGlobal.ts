import type { FindGlobal, FindGlobalArgs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, queryRef } from './refs.js'

export const findGlobal: FindGlobal = async function findGlobal<T extends Record<string, unknown> = any>(this: ConvexAdapter, args: FindGlobalArgs) {
  const client = getClient(this)

  return (client.query(queryRef('payload/globals:findGlobal'), {
    slug: args.slug,
    where: args.where,
  })) as Promise<T>
}
