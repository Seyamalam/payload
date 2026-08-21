import type { CountVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

export const countVersions: CountVersions = function countVersions(this: ConvexAdapter) {
  return Promise.reject(new Error('countVersions is not implemented yet'))
}
