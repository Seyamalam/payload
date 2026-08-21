import type { FindOne, FindOneArgs, TypeWithID } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionFields, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const findOne: FindOne = async function findOne<T = TypeWithID>(
  this: ConvexAdapter,
  args: FindOneArgs,
) {
  const client = getClient(this)

  return client.query(queryRef('payload/collections:findOne'), {
    collection: args.collection,
    where: localizeWhere({
      fields: collectionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<null | T>
}
