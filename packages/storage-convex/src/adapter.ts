import type { Adapter, GeneratedAdapter, GenerateURL } from '@payloadcms/plugin-cloud-storage/types'

import type { ConvexClientConfig } from './types.js'

import { getConvexClient } from './client.js'
import { deleteFile } from './deleteFile.js'
import { getFile } from './getFile.js'
import { uploadFile } from './uploadFile.js'

interface CreateConvexAdapterArgs {
  clientConfig?: ConvexClientConfig
  generateURL?: GenerateURL
  useCompositePrefixes?: boolean
}

export function createConvexAdapter({
  clientConfig,
  generateURL,
  useCompositePrefixes = false,
}: CreateConvexAdapterArgs): Adapter {
  return ({ collection, prefix = '' }): GeneratedAdapter => ({
    name: 'convex',

    ...(generateURL && {
      generateURL: ({ filename, prefix: urlPrefix = '' }) =>
        generateURL({
          collection,
          data: { prefix: urlPrefix },
          filename,
          prefix: urlPrefix,
        }),
    }),

    handleDelete: ({ doc: { prefix: docPrefix = '' }, filename }) =>
      deleteFile({
        client: getConvexClient(clientConfig),
        collectionPrefix: prefix,
        docPrefix,
        filename,
        useCompositePrefixes,
      }),

    handleUpload: ({ data, file }) =>
      uploadFile({
        buffer: file.buffer,
        client: getConvexClient(clientConfig),
        collectionPrefix: prefix,
        docPrefix: data.prefix,
        filename: file.filename,
        mimeType: file.mimeType,
        useCompositePrefixes,
      }),

    staticHandler: (
      req,
      { headers, params: { filename, prefix: prefixQueryParam, uploadReference } },
    ) =>
      getFile({
        client: getConvexClient(clientConfig),
        collection,
        filename,
        incomingHeaders: headers,
        prefix,
        prefixQueryParam,
        req,
        uploadReference,
        useCompositePrefixes,
      }),
  })
}
