import type {
  FindVersions,
  FindVersionsArgs,
  JsonObject,
  PaginatedDocs,
  TypeWithVersion,
} from 'payload'

import type { ConvexAdapter } from './types.js'

import { collectionVersionFields, localizeSort, localizeWhere } from './localization.js'
import { getClient, queryRef } from './refs.js'

export const findVersions: FindVersions = async function findVersions<T = JsonObject>(
  this: ConvexAdapter,
  args: FindVersionsArgs,
) {
  const client = getClient(this)
  const fields = collectionVersionFields({ slug: args.collection, payload: this.payload })

  return client.query(queryRef('payload/versions:findVersions'), {
    collectionSlug: args.collection,
    limit: args.limit,
    page: args.page,
    pagination: args.pagination,
    sort: localizeSort({
      fields,
      locale: args.locale,
      payload: this.payload,
      sort: args.sort,
    }),
    where: localizeWhere({
      fields,
      locale: args.locale,
      payload: this.payload,
      where: args.where,
    }),
  }) as Promise<PaginatedDocs<TypeWithVersion<T>>>
}
