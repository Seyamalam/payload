import type { DeleteMany } from 'payload'

import type { ConvexAdapter } from './types.js'

export const deleteMany: DeleteMany = function deleteMany(this: ConvexAdapter) {
  return Promise.reject(new Error('deleteMany is not implemented yet'))
}
