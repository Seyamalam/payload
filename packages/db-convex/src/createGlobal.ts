import type { CreateGlobal } from 'payload'

import type { ConvexAdapter } from './types.js'

export const createGlobal: CreateGlobal = function createGlobal(this: ConvexAdapter) {
  return Promise.reject(new Error('createGlobal is not implemented yet'))
}
