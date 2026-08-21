import type { FindVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

export const findVersions: FindVersions = function findVersions(this: ConvexAdapter) {
  return Promise.reject(new Error('findVersions is not implemented yet'))
}
