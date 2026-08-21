import type { UpdateJobs } from 'payload'

import type { ConvexAdapter } from './types.js'

export const updateJobs: UpdateJobs = function updateJobs(this: ConvexAdapter) {
  return Promise.reject(new Error('updateJobs is not implemented yet'))
}
