import type { UpdateMany } from 'payload'

import type { ConvexAdapter } from './types.js'

export const updateMany: UpdateMany = function updateMany(this: ConvexAdapter) {
  return Promise.reject(new Error('updateMany is not implemented yet'))
}
