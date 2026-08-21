import type { ConvexHttpClient } from 'convex/browser'
import type { BaseDatabaseAdapter } from 'payload'

export type Args = {
  /**
   * Convex deploy key used for admin auth against the deployment.
   * Falls back to process.env.CONVEX_DEPLOY_KEY inside connect.
   */
  adminKey?: string
  /** Path to read and write migration files from */
  migrationDir?: string
  /**
   * URL of the Convex deployment, e.g. https://small-mouse-123.convex.cloud
   * Falls back to process.env.CONVEX_URL inside connect.
   */
  url?: string
}

export type ConvexAdapter = {
  adminKey?: string
  client?: ConvexHttpClient
  url?: string
} & BaseDatabaseAdapter

declare module 'payload' {
  export interface DatabaseAdapter extends ConvexAdapter {}
}
