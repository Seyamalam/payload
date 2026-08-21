import type { UpdateGlobal, UpdateGlobalArgs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef } from './refs.js'

export const updateGlobal: UpdateGlobal = async function updateGlobal<T extends Record<string, unknown>>(this: ConvexAdapter, args: UpdateGlobalArgs<T>) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/globals:updateGlobal'), {
    slug: args.slug,
    data: args.data,
  })) as Promise<T>
}
