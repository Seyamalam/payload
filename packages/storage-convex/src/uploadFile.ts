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

const queryRef = (name: string): FunctionReference<'query'> =>
  name as unknown as FunctionReference<'query'>

type StoredMetadata = {
  contentType?: string
  size?: number
} | null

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

  const body = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength)

  const response = await fetch(uploadUrl.uploadUrl, {
    body,
    headers: {
      'Content-Type': mimeType,
    },
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error(`Failed to upload file to Convex storage: ${response.status}`)
  }

  const parsed = (await response.json()) as { storageId?: unknown }

  if (typeof parsed?.storageId !== 'string' || parsed.storageId.length === 0) {
    throw new Error('Convex storage upload did not return a valid storageId')
  }

  await client.mutation(mutationRef('payload/files:recordUpload'), {
    contentType: mimeType,
    filename,
    filesize: buffer.length,
    key: fileKey,
    storageId: parsed.storageId,
  })

  const stored = (await client.query(queryRef('payload/files:getUrlByKey'), {
    key: fileKey,
  })) as StoredMetadata

  if (!stored) {
    throw new Error(`Convex storage round-trip failed: no metadata found for key "${fileKey}"`)
  }

  if (typeof stored.size === 'number' && stored.size !== buffer.length) {
    throw new Error(
      `Convex storage round-trip size mismatch for "${filename}": expected ${buffer.length}, got ${stored.size}`,
    )
  }
}
