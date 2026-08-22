# @payloadcms/storage-convex

Convex file storage adapter for Payload. Part of a fork of Payload CMS (MIT) running on [Convex](https://convex.dev).

## Features

- Uploads go directly to Convex file storage through a generated upload URL (bytes never pass through a mutation argument)
- Reads are proxied through Payload's `staticHandler`, preserving collection read access control — no public blob URLs are exposed by default
- HTTP Range requests (video seeking, resumable downloads): serves `206 Partial Content`, rejects unsatisfiable ranges with `416`
- Optional `generateURL` for collections that disable Payload access control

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

### Public URLs

By default file bytes are proxied through the static handler so Payload access control applies. If a collection sets `disablePayloadAccessControl: true`, you can serve files from a public URL instead:

```ts
convexStorage({
  collections: {
    media: { disablePayloadAccessControl: true },
  },
  generateURL: ({ collection, filename, prefix }) => {
    return `${process.env.CDN_URL}/${prefix}/${filename}`
  },
})
```

## Environment

| Variable     | Purpose                                                            |
| ------------ | ------------------------------------------------------------------ |
| `CONVEX_URL` | Convex deployment URL, e.g. `https://small-mouse-123.convex.cloud` |

## Not yet supported

- Client (browser) multipart uploads (`clientUploads`)

## License

MIT — see [LICENSE.md](./LICENSE.md). Based on [Payload CMS](https://github.com/payloadcms/payload).
