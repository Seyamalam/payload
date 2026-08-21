import type { DeleteVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionVersionFields, globalVersionFields, localizeWhere } from './localization.js'
import { getClient, mutationRef } from './refs.js'

export const deleteVersions: DeleteVersions = async function deleteVersions(
  this: ConvexAdapter,
  args,
) {
  const client = getClient(this)
  const fields = args.collection
    ? collectionVersionFields({ slug: args.collection, payload: this.payload })
    : globalVersionFields({ slug: args.globalSlug, payload: this.payload })

  return client
    .mutation(mutationRef('payload/versions:deleteVersions'), {
      collectionSlug: args.collection,
      globalSlug: args.globalSlug,
      where: localizeWhere({
        fields,
        locale: args.locale,
        payload: this.payload,
        where: args.where,
      }),
    })
    .then(() => undefined) as Promise<void>
}
