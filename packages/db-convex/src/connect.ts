import type { Connect } from 'payload'

import { ConvexHttpClient } from 'convex/browser'

import type { ConvexAdapter } from './types.js'

export const connect: Connect = function connect(
  this: ConvexAdapter,
  _options = {
    hotReload: false,
  },
) {
  if (!this.client) {
    const url = this.url || process.env.CONVEX_URL

    if (!url) {
      throw new Error('Error: missing Convex deployment URL. Pass `url` or set CONVEX_URL.')
    }

    this.client = new ConvexHttpClient(url)
  }

  return Promise.resolve()
}
