import type { FunctionReference } from 'convex/server'
import type { KVAdapter, KVAdapterResult, KVStoreValue } from 'payload'

import { ConvexHttpClient } from 'convex/browser'

const getQueryRef = (name: string): FunctionReference<'query'> =>
  name as unknown as FunctionReference<'query'>

const getMutationRef = (name: string): FunctionReference<'mutation'> =>
  name as unknown as FunctionReference<'mutation'>

export class ConvexKVAdapter implements KVAdapter {
  client: ConvexHttpClient

  constructor(
    readonly keyPrefix: string,
    client: ConvexHttpClient,
  ) {
    this.client = client
  }

  async clear(): Promise<void> {
    await this.client.mutation(getMutationRef('payload/kv:clear'), {})
  }

  async delete(key: string): Promise<void> {
    await this.client.mutation(getMutationRef('payload/kv:delete'), {
      key: `${this.keyPrefix}${key}`,
    })
  }

  async get<T extends KVStoreValue>(key: string): Promise<null | T> {
    const data = await this.client.query(getQueryRef('payload/kv:get'), {
      key: `${this.keyPrefix}${key}`,
    })

    if (data === null || data === undefined) {
      return null
    }

    return JSON.parse(data as string)
  }

  async has(key: string): Promise<boolean> {
    const exists = await this.client.query(getQueryRef('payload/kv:has'), {
      key: `${this.keyPrefix}${key}`,
    })

    return Boolean(exists)
  }

  async keys(): Promise<string[]> {
    const prefixedKeys = (await this.client.query(getQueryRef('payload/kv:keys'), {
      prefix: this.keyPrefix,
    })) as string[]

    if (!this.keyPrefix) {
      return prefixedKeys
    }

    const strippedKeys: string[] = []

    for (const key of prefixedKeys) {
      if (key.startsWith(this.keyPrefix)) {
        strippedKeys.push(key.slice(this.keyPrefix.length))
      }
    }

    return strippedKeys
  }

  async set(key: string, data: KVStoreValue): Promise<void> {
    await this.client.mutation(getMutationRef('payload/kv:set'), {
      key: `${this.keyPrefix}${key}`,
      value: JSON.stringify(data),
    })
  }
}

export type ConvexKVAdapterOptions = {
  /**
   * Optional prefix for keys to isolate the store
   *
   * @default 'payload-kv:'
   */
  keyPrefix?: string
  /** Convex deployment URL (e.g., 'https://small-mouse-123.convex.cloud'). Defaults to process.env.CONVEX_URL */
  url?: string
}

export const convexKVAdapter = (options: ConvexKVAdapterOptions = {}): KVAdapterResult => {
  const keyPrefix = options.keyPrefix ?? 'payload-kv:'
  const url = options.url ?? process.env.CONVEX_URL

  if (!url) {
    throw new Error('url or CONVEX_URL env variable is required')
  }

  return {
    init: () => new ConvexKVAdapter(keyPrefix, new ConvexHttpClient(url)),
  }
}
