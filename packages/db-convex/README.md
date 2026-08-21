# @payloadcms/db-convex

Convex database adapter for Payload. This package is part of a fork of Payload CMS (MIT) that runs on [Convex](https://convex.dev).

> **Status: scaffold.** Lifecycle wiring (connect/destroy/transactions) is implemented; all data operations throw until subsequent milestones land.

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

## Environment

| Variable | Purpose |
| --- | --- |
| `CONVEX_URL` | Convex deployment URL, e.g. `https://small-mouse-123.convex.cloud` |
| `CONVEX_DEPLOY_KEY` | Reserved for function-level authorization (not yet used) |

## Convex backend functions

The adapter calls Convex functions by string reference (`payload/collections:create`, `payload/kv:get`, `payload/files:recordUpload`, ...). The functions live in this package's [`convex/`](./convex) folder and must be included in your app's Convex deployment:

1. Copy or re-export the modules from `@payloadcms/db-convex/convex` into your app's `convex/` folder.
2. Merge the provided schema into your `convex/schema.ts`.
3. Run `npx convex dev` as usual.

## Transactions

Each Payload database operation maps to exactly one Convex mutation, which is ACID-transactional. Cross-operation request transactions are not supported (`beginTransaction` resolves `null`) and Payload degrades gracefully to per-operation atomicity.

## License

MIT — see [LICENSE.md](./LICENSE.md). Based on [Payload CMS](https://github.com/payloadcms/payload).
