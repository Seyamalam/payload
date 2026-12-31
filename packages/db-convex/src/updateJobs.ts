import type { Job, UpdateJobs } from 'payload'

import type { ConvexAdapter } from './types.js'

import { getClient, mutationRef, normalizeSort } from './refs.js'

export const updateJobs: UpdateJobs = async function updateJobs(this: ConvexAdapter, args) {
  const client = getClient(this)

  return (client.mutation(mutationRef('payload/jobs:updateJobs'), {
    id: args.id,
    data: args.data,
    limit: args.limit,
    sort: normalizeSort(args.sort),
    where: args.where,
  })) as Promise<Job[] | null>
}
