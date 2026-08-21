import type { DeleteVersions } from 'payload'

import type { ConvexAdapter } from './types.js'

export const deleteVersions: DeleteVersions = function deleteVersions(this: ConvexAdapter) {
  return Promise.reject(new Error('deleteVersions is not implemented yet'))
}
