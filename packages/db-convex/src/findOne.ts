import type { FindOne } from 'payload'

import type { ConvexAdapter } from './types.js'

export const findOne: FindOne = function findOne(this: ConvexAdapter) {
  return Promise.reject(new Error('findOne is not implemented yet'))
}
