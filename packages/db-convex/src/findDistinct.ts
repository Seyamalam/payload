import type { FindDistinct } from 'payload'

import type { ConvexAdapter } from './types.js'

export const findDistinct: FindDistinct = function findDistinct(this: ConvexAdapter) {
  return Promise.reject(new Error('findDistinct is not implemented yet'))
}
