import type { GenericMutationCtx, GenericQueryCtx } from 'convex/server'
import type { AnyDataModel } from 'convex/server'

import type { PayloadDoc } from './where.js'

export type QueryDb = GenericQueryCtx<AnyDataModel>['db']
export type MutationDb = GenericMutationCtx<AnyDataModel>['db']

export const SCAN_LIMIT = 10_000

export type DocBody = {
  createdAt: string
  data: PayloadDoc
  id: string
  updatedAt: string
}

export type StoredDoc = DocBody & {
  _id: unknown
}

type IndexRange = {
  eq: (field: string, value: string) => IndexRange
}

type IndexedQuery = {
  withIndex: (
    name: string,
    builder: (q: IndexRange) => IndexRange,
  ) => {
    take: (n: number) => Promise<unknown[]>
    unique: () => Promise<unknown>
  }
}

export async function fetchStored(db: QueryDb | MutationDb, table: string): Promise<StoredDoc[]> {
  return (await db.query(table).take(SCAN_LIMIT)) as unknown as StoredDoc[]
}

export async function findStoredById(
  db: QueryDb | MutationDb,
  table: string,
  id: string,
): Promise<StoredDoc | undefined> {
  const result = await (db.query(table) as unknown as IndexedQuery)
    .withIndex('by_payload_id', (q) => q.eq('id', id))
    .unique()

  return (result ?? undefined) as StoredDoc | undefined
}

export async function replaceStored(
  db: MutationDb,
  target: StoredDoc,
  body: DocBody,
): Promise<void> {
  await (db.replace as (id: unknown, doc: Record<string, unknown>) => Promise<void>)(
    target._id,
    body,
  )
}

export async function deleteStoredDoc(db: MutationDb, target: StoredDoc): Promise<void> {
  await (db.delete as (id: unknown) => Promise<void>)(target._id)
}

export function toView(stored: DocBody): PayloadDoc {
  return {
    ...stored.data,
    createdAt: stored.createdAt,
    id: stored.id,
    updatedAt: stored.updatedAt,
  }
}
