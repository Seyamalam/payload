import type { FindGlobal } from 'payload'

import type { ConvexAdapter } from './types.js'

export const findGlobal: FindGlobal = function findGlobal(this: ConvexAdapter) {
  return Promise.reject(new Error('findGlobal is not implemented yet'))
}
