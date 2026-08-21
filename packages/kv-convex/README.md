# @payloadcms/kv-convex

Convex key-value store adapter for Payload. Part of a fork of Payload CMS (MIT) running on [Convex](https://convex.dev).

> **Status: Node-side adapter complete.** Requires the `payload/kv:*` Convex functions shipped with `@payloadcms/db-convex` to be deployed to your Convex deployment.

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
  }),
})
```

## Environment

| Variable | Purpose |
| --- | --- |
| `CONVEX_URL` | Convex deployment URL, e.g. `https://small-mouse-123.convex.cloud` |

## License

MIT — see [LICENSE.md](./LICENSE.md). Based on [Payload CMS](https://github.com/payloadcms/payload).
