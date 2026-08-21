# @payloadcms/storage-convex

Convex file storage adapter for Payload. Part of a fork of Payload CMS (MIT) running on [Convex](https://convex.dev).

> **Status: Node-side adapter complete.** Requires the `payload/files:*` Convex functions shipped with `@payloadcms/db-convex` to be deployed to your Convex deployment.

## Install

```sh
pnpm add @payloadcms/storage-convex
```

## Usage

```ts
import { buildConfig } from 'payload'
import { convexStorage } from '@payloadcms/storage-convex'

export default buildConfig({
  storage: [
    convexStorage({
      collections: {
        media: true,
      },
    }),
  ],
})
```

Files are uploaded directly to Convex file storage through a generated upload URL (bytes never pass through a mutation argument). Reads are proxied through Payload's `staticHandler`, preserving collection read access control — no public blob URLs are exposed by default.

## Environment

| Variable | Purpose |
| --- | --- |
| `CONVEX_URL` | Convex deployment URL, e.g. `https://small-mouse-123.convex.cloud` |
| `CONVEX_DEPLOY_KEY` | Reserved for function-level authorization (not yet used) |

## Not yet supported

- Client (browser) multipart uploads (`clientUploads`)
- Range requests (video seeking)

## License

MIT — see [LICENSE.md](./LICENSE.md). Based on [Payload CMS](https://github.com/payloadcms/payload).
