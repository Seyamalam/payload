import type { DatabaseAdapterObj, Payload } from 'payload'

import { createDatabaseAdapter } from 'payload'

import type { Args, ConvexAdapter } from './types.js'

import { beginTransaction } from './beginTransaction.js'
import { commitTransaction } from './commitTransaction.js'
import { connect } from './connect.js'
import { count } from './count.js'
import { countGlobalVersions } from './countGlobalVersions.js'
import { countVersions } from './countVersions.js'
import { create } from './create.js'
import { createGlobal } from './createGlobal.js'
import { createGlobalVersion } from './createGlobalVersion.js'
import { createVersion } from './createVersion.js'
import { deleteMany } from './deleteMany.js'
import { deleteOne } from './deleteOne.js'
import { deleteVersions } from './deleteVersions.js'
import { destroy } from './destroy.js'
import { find } from './find.js'
import { findDistinct } from './findDistinct.js'
import { findGlobal } from './findGlobal.js'
import { findGlobalVersions } from './findGlobalVersions.js'
import { findOne } from './findOne.js'
import { findVersions } from './findVersions.js'
import { generateConvexSchema } from './generateSchema.js'
import { init } from './init.js'
import { queryDrafts } from './queryDrafts.js'
import { rollbackTransaction } from './rollbackTransaction.js'
import { updateGlobal } from './updateGlobal.js'
import { updateGlobalVersion } from './updateGlobalVersion.js'
import { updateJobs } from './updateJobs.js'
import { updateMany } from './updateMany.js'
import { updateOne } from './updateOne.js'
import { updateVersion } from './updateVersion.js'
import { upsert } from './upsert.js'

export function convexAdapter(args: Args): DatabaseAdapterObj<ConvexAdapter> {
  function adapter({ payload }: { payload: Payload }) {
    const convexAdapterResult = createDatabaseAdapter<ConvexAdapter>({
      name: 'convex',
      adminKey: args.adminKey,
      allowIDOnCreate: true,
      defaultIDType: 'text',
      migrationDir: args.migrationDir,
      packageName: '@payloadcms/db-convex',
      payload,
      url: args.url,

      // DatabaseAdapter
      beginTransaction,
      commitTransaction,
      connect,
      count,
      countGlobalVersions,
      countVersions,
      create,
      createGlobal,
      createGlobalVersion,
      createVersion,
      deleteMany,
      deleteOne,
      deleteVersions,
      destroy,
      find,
      findDistinct,
      findGlobal,
      findGlobalVersions,
      findOne,
      findVersions,
      init,
      queryDrafts,
      rollbackTransaction,
      updateGlobal,
      updateGlobalVersion,
      updateJobs,
      updateMany,
      updateOne,
      updateVersion,
      upsert,
    })

    return convexAdapterResult
  }

  return {
    name: 'convex',
    allowIDOnCreate: true,
    defaultIDType: 'text',
    init: adapter,
  }
}

export type { Args, ConvexAdapter }

export { generateConvexSchema }
