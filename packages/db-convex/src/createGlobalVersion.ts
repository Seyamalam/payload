import type { CreateGlobalVersion, CreateGlobalVersionArgs, JsonObject, TypeWithVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const createGlobalVersion: CreateGlobalVersion = async function createGlobalVersion<T extends JsonObject = JsonObject>(this: ConvexAdapter, args: CreateGlobalVersionArgs<T>) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/versions:createGlobalVersion'), {
    autosave: args.autosave,
    createdAt: args.createdAt,
    globalSlug: args.globalSlug,
    updatedAt: args.updatedAt,
    versionData: args.versionData,
  })) as Promise<Omit<TypeWithVersion<T>, 'parent'>>
}
