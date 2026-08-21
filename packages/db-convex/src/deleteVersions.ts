import type { DeleteVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const deleteVersions: DeleteVersions = async function deleteVersions(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/versions:deleteVersions'), {
    collectionSlug: args.collection,
    globalSlug: args.globalSlug,
    where: args.where,
  }).then(() => undefined)) as Promise<void>
}
