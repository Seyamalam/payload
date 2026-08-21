import type { Create } from 'payload'

import type { ConvexAdapter } from './types.js'

export const create: Create = function create(this: ConvexAdapter) {
  return Promise.reject(new Error('create is not implemented yet'))
}
