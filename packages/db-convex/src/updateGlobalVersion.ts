import type { JsonObject, TypeWithVersion, UpdateGlobalVersion, UpdateGlobalVersionArgs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const updateGlobalVersion: UpdateGlobalVersion = async function updateGlobalVersion<T extends JsonObject = JsonObject>(this: ConvexAdapter, args: UpdateGlobalVersionArgs<T>) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/versions:updateGlobalVersion'), {
    id: args.id,
    global: args.global,
    versionData: args.versionData,
    where: args.where,
  })) as Promise<TypeWithVersion<T>>
}
