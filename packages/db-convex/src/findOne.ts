import type { FindOne, FindOneArgs, TypeWithID } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, queryRef } from './refs.js'

export const findOne: FindOne = async function findOne<T = TypeWithID>(this: ConvexAdapter, args: FindOneArgs) {
  const client = getClient(this)

  return (client.query(queryRef('payload/collections:findOne'), {
    collection: args.collection,
    where: args.where,
  })) as Promise<null | T>
}
