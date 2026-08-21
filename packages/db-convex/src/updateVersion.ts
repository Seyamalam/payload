import type { JsonObject, TypeWithVersion, UpdateVersion, UpdateVersionArgs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const updateVersion: UpdateVersion = async function updateVersion<T extends JsonObject = JsonObject>(this: ConvexAdapter, args: UpdateVersionArgs<T>) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/versions:updateVersion'), {
    id: args.id,
    collectionSlug: args.collection,
    versionData: args.versionData,
    where: args.where,
  })) as Promise<TypeWithVersion<T>>
}
