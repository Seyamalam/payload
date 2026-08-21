import type { DeleteOne } from 'payload'

import type { ConvexAdapter } from './types.js'

export const deleteOne: DeleteOne = function deleteOne(this: ConvexAdapter) {
  return Promise.reject(new Error('deleteOne is not implemented yet'))
}
