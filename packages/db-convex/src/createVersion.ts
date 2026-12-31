import type { CreateVersion, CreateVersionArgs, JsonObject, TypeWithVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const createVersion: CreateVersion = async function createVersion<T extends JsonObject = JsonObject>(this: ConvexAdapter, args: CreateVersionArgs<T>) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/versions:createVersion'), {
    autosave: args.autosave,
    collectionSlug: args.collectionSlug,
    createdAt: args.createdAt,
    parent: args.parent,
    updatedAt: args.updatedAt,
    versionData: args.versionData,
  })) as Promise<TypeWithVersion<T>>
}
