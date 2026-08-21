import type { UpdateVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

export const updateVersion: UpdateVersion = function updateVersion(this: ConvexAdapter) {
  return Promise.reject(new Error('updateVersion is not implemented yet'))
}
