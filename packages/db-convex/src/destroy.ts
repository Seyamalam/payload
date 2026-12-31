import type { Destroy } from 'payload'

import type { ConvexAdapter } from './types.js'

export const destroy: Destroy = function destroy(this: ConvexAdapter) {
  this.client = undefined

  return Promise.resolve()
}
