import type { Count } from 'payload'

import type { ConvexAdapter } from './types.js'

export const count: Count = function count(this: ConvexAdapter) {
  return Promise.reject(new Error('count is not implemented yet'))
}
