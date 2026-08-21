import type { CountVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionVersionFields, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const countVersions: CountVersions = async function countVersions(
  this: ConvexAdapter,
  args,
) {
  const client = getClient(this)

  return client.query(queryRef('payload/versions:countVersions'), {
    collectionSlug: args.collection,
    where: localizeWhere({
      fields: collectionVersionFields({ slug: args.collection, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<{ totalDocs: number }>
}
