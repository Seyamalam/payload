import type { ConvexHttpClient } from 'convex/browser'
import type { FunctionReference } from 'convex/server'

import { getFileKey } from '@payloadcms/plugin-cloud-storage/utilities'

interface DeleteFileArgs {
  client: ConvexHttpClient
  collectionPrefix?: string
  docPrefix: string
  filename: string
  useCompositePrefixes?: boolean
}

const mutationRef = (name: string): FunctionReference<'mutation'> =>
  name as unknown as FunctionReference<'mutation'>

export async function deleteFile({
  client,
  collectionPrefix = '',
  docPrefix,
  filename,
  useCompositePrefixes = false,
}: DeleteFileArgs): Promise<void> {
  const { fileKey } = getFileKey({
    collectionPrefix,
    docPrefix,
    filename,
    useCompositePrefixes,
  })

  await client.mutation(mutationRef('payload/files:deleteByKey'), { key: fileKey })
}
