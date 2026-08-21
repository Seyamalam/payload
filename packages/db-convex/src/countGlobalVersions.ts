import type { CountGlobalVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

import { globalVersionFields, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const countGlobalVersions: CountGlobalVersions = async function countGlobalVersions(
  this: ConvexAdapter,
  args,
) {
  const client = getClient(this)

  return client.query(queryRef('payload/versions:countGlobalVersions'), {
    global: args.global,
    where: localizeWhere({
      fields: globalVersionFields({ slug: args.global, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<{ totalDocs: number }>
}
