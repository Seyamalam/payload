import { ConvexHttpClient } from 'convex/browser'

import type { ConvexClientConfig } from './types.js'

const clientsByURL = new Map<string, ConvexHttpClient>()

export function resolveConvexURL(client?: ConvexClientConfig): string {
  const url = client?.url || process.env.CONVEX_URL

  if (!url) {
    throw new Error('Error: missing Convex deployment URL. Pass `client.url` or set CONVEX_URL.')
  }

  return url
}

export function getConvexClient(clientConfig?: ConvexClientConfig): ConvexHttpClient {
  const url = resolveConvexURL(clientConfig)

  let client = clientsByURL.get(url)

  if (!client) {
    client = new ConvexHttpClient(url)
    clientsByURL.set(url, client)
  }

  return client
}
