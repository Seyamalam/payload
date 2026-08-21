import type { ConvexHttpClient } from 'convex/browser'
import type { FunctionReference } from 'convex/server'

import { getFileKey } from '@payloadcms/plugin-cloud-storage/utilities'

interface UploadFileArgs {
  buffer: Buffer
  client: ConvexHttpClient
  collectionPrefix?: string
  docPrefix?: string
  filename: string
  mimeType: string
  useCompositePrefixes?: boolean
}

const mutationRef = (name: string): FunctionReference<'mutation'> =>
  name as unknown as FunctionReference<'mutation'>

export async function uploadFile({
  buffer,
  client,
  collectionPrefix = '',
  docPrefix,
  filename,
  mimeType,
  useCompositePrefixes = false,
}: UploadFileArgs): Promise<void> {
  const { fileKey } = getFileKey({
    collectionPrefix,
    docPrefix,
    filename,
    useCompositePrefixes,
  })

  const uploadUrl = (await client.mutation(mutationRef('payload/files:generateUploadUrl'), {})) as {
    uploadUrl: string
  }

  const response = await fetch(uploadUrl.uploadUrl, {
    body: new Uint8Array(buffer),
    headers: {
      'Content-Type': mimeType,
    },
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error(`Failed to upload file to Convex storage: ${response.status}`)
  }

  const { storageId } = (await response.json()) as { storageId: string }

  await client.mutation(mutationRef('payload/files:recordUpload'), {
    contentType: mimeType,
    filename,
    filesize: buffer.length,
    key: fileKey,
    storageId,
  })
}
