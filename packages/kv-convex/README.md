# @payloadcms/kv-convex

Convex key-value store adapter for Payload. Part of a fork of Payload CMS (MIT) running on [Convex](https://convex.dev).

Values are JSON-serialized strings stored in the `payload_kv` table with prefix isolation and index-backed key listing. Requires the `payload/kv:*` Convex functions shipped with `@payloadcms/db-convex` to be deployed to your Convex deployment.

## Install

```sh
pnpm add @payloadcms/kv-convex
```

## Usage

```ts
import { buildConfig } from 'payload'
import { convexKVAdapter } from '@payloadcms/kv-convex'

export default buildConfig({
  kv: convexKVAdapter({
    url: process.env.CONVEX_URL,
    // keyPrefix: 'payload-kv:', // optional store isolation, default 'payload-kv:'
  }),
})
```

## Environment

| Variable     | Purpose                                                            |
| ------------ | ------------------------------------------------------------------ |
| `CONVEX_URL` | Convex deployment URL, e.g. `https://small-mouse-123.convex.cloud` |

## License

MIT — see [LICENSE.md](./LICENSE.md). Based on [Payload CMS](https://github.com/payloadcms/payload).
