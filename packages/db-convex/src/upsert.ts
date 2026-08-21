import type { Upsert } from 'payload'

import type { ConvexAdapter } from './types.js'

export const upsert: Upsert = function upsert(this: ConvexAdapter) {
  return Promise.reject(new Error('upsert is not implemented yet'))
}
