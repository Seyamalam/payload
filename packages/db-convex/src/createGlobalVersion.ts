import type { CreateGlobalVersion } from 'payload'

import type { ConvexAdapter } from './types.js'

export const createGlobalVersion: CreateGlobalVersion =
  async function createGlobalVersion(this: ConvexAdapter) {
    return Promise.reject(new Error('createGlobalVersion is not implemented yet'))
  }
