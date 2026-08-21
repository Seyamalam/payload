import type { CountGlobalVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

export const countGlobalVersions: CountGlobalVersions = function countGlobalVersions(
  this: ConvexAdapter,
) {
  return Promise.reject(new Error('countGlobalVersions is not implemented yet'))
}
