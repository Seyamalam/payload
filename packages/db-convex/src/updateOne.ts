import type { UpdateOne } from 'payload'

import type { ConvexAdapter } from './types.js'

export const updateOne: UpdateOne = function updateOne(this: ConvexAdapter) {
  return Promise.reject(new Error('updateOne is not implemented yet'))
}
