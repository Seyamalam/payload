# @payloadcms/db-convex

Convex database adapter for Payload. This package is part of a fork of Payload CMS (MIT) that runs on [Convex](https://convex.dev).

## Features

- Full CRUD, pagination, filtering and sorting over Convex
- Versions + drafts (collections and globals), including `queryDrafts`
- Globals family
- Atomic job claiming for the jobs queue (single-mutation transactions)
- Localization: where/sort/distinct paths against localized fields are translated to the requested locale's storage shape (fallback handled by Payload core)
- Schema generator: emits per-collection Convex table definitions from your Payload config

## Install

```sh
pnpm add @payloadcms/db-convex
```

## Usage

```ts
import { buildConfig } from 'payload'
import { convexAdapter } from '@payloadcms/db-convex'

export default buildConfig({
  db: convexAdapter({
    url: process.env.CONVEX_URL,
  }),
})
```

IDs are opaque strings (`defaultIDType: 'text'`).

## Environment

| Variable     | Purpose                                                            |
| ------------ | ------------------------------------------------------------------ |
| `CONVEX_URL` | Convex deployment URL, e.g. `https://small-mouse-123.convex.cloud` |

## Convex backend functions

The adapter calls Convex functions by string reference (`payload/collections:create`, `payload/kv:get`, `payload/files:recordUpload`, ...). The functions live in this package's [`convex/`](./convex) folder and must be included in your app's Convex deployment:

1. Copy or re-export the modules from `@payloadcms/db-convex/convex` into your app's `convex/` folder.
2. Merge tables into your `convex/schema.ts`:
   - The built-in tables ship in `convex/tables.ts` (`payload_kv`, `payload_files`, `payload_globals`, `payload_global_versions`, `payload_jobs`).
   - For each of your collections, generate matching tables with the schema generator:

```ts
import { generateConvexSchema } from '@payloadcms/db-convex'
import { myPayloadConfig } from './payload.config.js'

const { source, warnings } = generateConvexSchema({ config: myPayloadConfig })

console.log(source) // paste the payloadTables object into your convex/schema.ts
```

The generated tables use the wrapper shape `{ id, createdAt, updatedAt, data }` with a `by_payload_id` index; versions tables add `parent`/`latest` indexes. Top-level scalar fields are promoted to optional indexed columns. 3. Run `npx convex dev` as usual.

Note: `by_id` is a reserved Convex index name — all Payload tables use `by_payload_id`.

## Transactions

Each Payload database operation maps to exactly one Convex mutation, which is ACID-transactional. Cross-operation request transactions are not supported (`beginTransaction` resolves `null`) and Payload degrades gracefully to per-operation atomicity.

## Limits

The query evaluator performs bounded scans (10k documents per operation) with in-function filtering. Geo operators (`near`, `within`, `intersects`) throw.

## License

MIT — see [LICENSE.md](./LICENSE.md). Based on [Payload CMS](https://github.com/payloadcms/payload).
