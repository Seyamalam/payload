import type { ConvexHttpClient } from 'convex/browser'
import type { FunctionReference } from 'convex/server'
import type { CollectionConfig, PayloadRequest } from 'payload'

import {
  getFilePrefix as getDocPrefix,
  getFileKey,
} from '@payloadcms/plugin-cloud-storage/utilities'

import { buildRangeResponse } from './range.js'

interface GetFileArgs {
  client: ConvexHttpClient
  collection: CollectionConfig
  filename: string
  incomingHeaders?: Headers
  prefix: string
  prefixQueryParam?: string
  req: PayloadRequest
  uploadReference?: unknown
  useCompositePrefixes?: boolean
}

type FileMetadata = {
  contentType?: string
  etag?: string
  size?: number
  url: string
} | null

const queryRef = (name: string): FunctionReference<'query'> =>
  name as unknown as FunctionReference<'query'>

export async function getFile({
  client,
  collection,
  filename,
  incomingHeaders,
  prefix = '',
  prefixQueryParam,
  req,
  uploadReference,
  useCompositePrefixes = false,
}: GetFileArgs): Promise<Response> {
  try {
    const docPrefix = await getDocPrefix({
      collection,
      filename,
      prefixQueryParam,
      req,
      uploadReference,
    })

    const { fileKey } = getFileKey({
      collectionPrefix: prefix,
      docPrefix,
      filename,
      useCompositePrefixes,
    })

    const metadata = (await client.query(queryRef('payload/files:getUrlByKey'), {
      key: fileKey,
    })) as FileMetadata

    if (!metadata) {
      return new Response(null, { status: 404, statusText: 'Not Found' })
    }

    const blob = await fetch(metadata.url)

    if (!blob.ok || !blob.body) {
      return new Response(null, { status: 404, statusText: 'Not Found' })
    }

    const headers = new Headers(incomingHeaders)

    if (metadata.contentType) {
      headers.set('Content-Type', metadata.contentType)
    }

    if (metadata.etag) {
      headers.set('ETag', metadata.etag)
    }

    if (metadata.contentType === 'image/svg+xml') {
      headers.set('Content-Security-Policy', "script-src 'none'")
    }

    let finalHeaders = headers

    if (
      collection.upload &&
      typeof collection.upload === 'object' &&
      typeof collection.upload.modifyResponseHeaders === 'function'
    ) {
      finalHeaders = collection.upload.modifyResponseHeaders({ headers }) || headers
    }

    const etagFromHeaders = req.headers.get('etag') || req.headers.get('if-none-match')

    if (etagFromHeaders && metadata.etag && etagFromHeaders === metadata.etag) {
      return new Response(null, {
        headers: finalHeaders,
        status: 304,
      })
    }

    const hasKnownSize = typeof metadata.size === 'number'

    if (!hasKnownSize) {
      return new Response(blob.body, {
        headers: finalHeaders,
        status: 200,
      })
    }

    return buildRangeResponse({
      baseHeaders: finalHeaders,
      body: blob.body,
      fileSize: metadata.size as number,
      rangeHeader: req.headers.get('range'),
    })
  } catch (_err: unknown) {
    return new Response('Internal Server Error', { status: 500 })
  }
}
