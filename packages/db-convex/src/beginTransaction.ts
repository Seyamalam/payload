import type { BeginTransaction } from 'payload'

export const beginTransaction: BeginTransaction = function beginTransaction() {
  return Promise.resolve(null)
}
