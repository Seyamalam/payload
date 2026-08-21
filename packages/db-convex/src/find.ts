import type { Find } from 'payload'

import type { ConvexAdapter } from './types.js'

export const find: Find = function find(this: ConvexAdapter) {
  return Promise.reject(new Error('find is not implemented yet'))
}
