import type {
  PluginOptions as CloudStoragePluginOptions,
  CollectionOptions,
} from '@payloadcms/plugin-cloud-storage/types'
import type { Config, StorageAdapter } from 'payload'

import { cloudStoragePlugin } from '@payloadcms/plugin-cloud-storage'

import type { ConvexStorageOptions } from './types.js'

import { createConvexAdapter } from './adapter.js'

export type { ConvexStorageOptions } from './types.js'

type ConvexStorageFactory = (convexStorageArgs: ConvexStorageOptions) => StorageAdapter

export const convexStorage: ConvexStorageFactory = (
  convexStorageOptions: ConvexStorageOptions,
): StorageAdapter => ({
  name: 'convex',
  collections: Object.keys(convexStorageOptions.collections),
  init: (incomingConfig: Config): Config => {
    const adapter = createConvexAdapter({
      clientConfig: convexStorageOptions.client,
      generateURL: convexStorageOptions.generateURL,
      useCompositePrefixes: convexStorageOptions.useCompositePrefixes,
    })

    const isPluginDisabled = convexStorageOptions.enabled === false

    if (isPluginDisabled) {
      return incomingConfig
    }

    // Add adapter to each collection option object
    const collectionsWithAdapter: CloudStoragePluginOptions['collections'] = Object.entries(
      convexStorageOptions.collections,
    ).reduce(
      (acc, [slug, collOptions]) => ({
        ...acc,
        [slug]: {
          ...(collOptions === true ? {} : collOptions),
          adapter,
        },
      }),
      {} as Record<string, CollectionOptions>,
    )

    // Set disableLocalStorage: true for collections specified in the plugin options
    const config = {
      ...incomingConfig,
      collections: (incomingConfig.collections || []).map((collection) => {
        if (!collectionsWithAdapter[collection.slug]) {
          return collection
        }

        return {
          ...collection,
          upload: {
            ...(typeof collection.upload === 'object' ? collection.upload : {}),
            disableLocalStorage: true,
          },
        }
      }),
    }

    return cloudStoragePlugin({
      alwaysInsertFields: convexStorageOptions.alwaysInsertFields,
      collections: collectionsWithAdapter,
      useCompositePrefixes: convexStorageOptions.useCompositePrefixes,
    })(config)
  },
})
