import type { QueryDrafts } from 'payload'

import type { ConvexAdapter } from './types.js'

export const queryDrafts: QueryDrafts = function queryDrafts(this: ConvexAdapter) {
  return Promise.reject(new Error('queryDrafts is not implemented yet'))
}
