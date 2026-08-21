import type { FindGlobal, FindGlobalArgs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { globalFields, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const findGlobal: FindGlobal = async function findGlobal<
  T extends Record<string, unknown> = any,
>(this: ConvexAdapter, args: FindGlobalArgs) {
  const client = getClient(this)

  return client.query(queryRef('payload/globals:findGlobal'), {
    slug: args.slug,
    where: localizeWhere({
      fields: globalFields({ slug: args.slug, payload: this.payload }),
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<T>
}
