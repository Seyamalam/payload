import type { ConvexHttpClient } from 'convex/browser'
import type { FunctionReference } from 'convex/server'
import type { Sort } from 'payload'

export function getClient(adapter: { client?: ConvexHttpClient }): ConvexHttpClient {
  if (!adapter.client) {
    throw new Error('Convex adapter is not connected')
  }

  return adapter.client
}

export function queryRef(name: string): FunctionReference<'query'> {
  return name as unknown as FunctionReference<'query'>
}

export function mutationRef(name: string): FunctionReference<'mutation'> {
  return name as unknown as FunctionReference<'mutation'>
}

export function normalizeSort(sort?: Sort): string | undefined {
  if (Array.isArray(sort)) {
    return sort[0]
  }

  return sort
}
