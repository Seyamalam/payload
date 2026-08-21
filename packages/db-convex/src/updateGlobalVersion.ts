import type { UpdateGlobalVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

export const updateGlobalVersion: UpdateGlobalVersion =
  async function updateGlobalVersion(this: ConvexAdapter) {
    return Promise.reject(new Error('updateGlobalVersion is not implemented yet'))
  }
