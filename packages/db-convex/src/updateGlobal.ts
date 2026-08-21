import type { UpdateGlobal } from 'payload'

import type { ConvexAdapter } from './types.js'

export const updateGlobal: UpdateGlobal = function updateGlobal(this: ConvexAdapter) {
  return Promise.reject(new Error('updateGlobal is not implemented yet'))
}
