import type { CreateVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

export const createVersion: CreateVersion = function createVersion(this: ConvexAdapter) {
  return Promise.reject(new Error('createVersion is not implemented yet'))
}
