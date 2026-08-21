import type {
  ClientUploadsConfig,
  CollectionOptions,
  GenerateURL,
} from '@payloadcms/plugin-cloud-storage/types'
import type { UploadCollectionSlug } from 'payload'

export type { CollectionOptions }

export type ConvexClientConfig = {
  /** Convex deploy key. Defaults to process.env.CONVEX_DEPLOY_KEY */
  adminKey?: string
  /** Convex deployment URL. Defaults to process.env.CONVEX_URL */
  url?: string
}

export interface ConvexStorageOptions {
  /**
   * When enabled, fields (like the prefix field) will always be inserted into
   * the collection schema regardless of whether the plugin is enabled.
   *
   * @default false
   */
  alwaysInsertFields?: boolean
  /** Connection settings for the target Convex deployment. */
  client?: ConvexClientConfig
  /**
   * Upload files in chunks through Payload before document creation.
   * Not yet supported by the Convex adapter.
   */
  clientUploads?: ClientUploadsConfig
  /**
   * Collection options to apply the Convex adapter to.
   */
  collections: Partial<Record<UploadCollectionSlug, Omit<CollectionOptions, 'adapter'> | true>>
  enabled?: boolean
  /**
   * Generates the public URL for an uploaded file. Only used when a collection
   * sets `disablePayloadAccessControl: true`; otherwise file bytes are proxied
   * through the adapter's static handler, which preserves Payload access control.
   */
  generateURL?: GenerateURL
  /**
   * When true, the collection-level prefix and document-level prefix are combined
   * (compositional). When false (default), document prefix overrides collection
   * prefix entirely.
   *
   * @default false
   */
  useCompositePrefixes?: boolean
}
