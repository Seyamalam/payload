import type { FindGlobalVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

export const findGlobalVersions: FindGlobalVersions =
  async function findGlobalVersions(this: ConvexAdapter) {
    return Promise.reject(new Error('findGlobalVersions is not implemented yet'))
  }
