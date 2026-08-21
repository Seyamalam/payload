import type { CreateGlobal, CreateGlobalArgs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const createGlobal: CreateGlobal = async function createGlobal<T extends Record<string, unknown>>(this: ConvexAdapter, args: CreateGlobalArgs<T>) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/globals:createGlobal'), {
    slug: args.slug,
    data: args.data,
  })) as Promise<T>
}
