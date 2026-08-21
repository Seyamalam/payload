import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ConvexHttpClient } from 'convex/browser'
import type { CollectionConfig, PayloadRequest } from 'payload'

import { getFile } from './getFile.js'

function collection(overrides: Partial<CollectionConfig> = {}): CollectionConfig {
  return {
    fields: [],
    slug: 'media',
    ...overrides,
  } as CollectionConfig
}

function mockClient(queryResult: unknown): ConvexHttpClient {
  return {
    query: vi.fn().mockResolvedValue(queryResult),
  } as unknown as ConvexHttpClient
}

function mockReq(headers: Record<string, string>): PayloadRequest {
  return {
    headers: new Headers(headers),
  } as unknown as PayloadRequest
}

function mockFetch(body: Uint8Array): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response(new Uint8Array(body), { status: 200 })),
  )
}

describe('getFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('should respond 404 when no metadata exists for the key', async () => {
    const response = await getFile({
      client: mockClient(null),
      collection: collection(),
      prefix: '',
      filename: 'file.pdf',
      prefixQueryParam: 'docs',
      req: mockReq({}),
    })

    expect(response.status).toBe(404)
  })

  it('should proxy the full file with metadata headers when no Range header is present', async () => {
    const bytes = new Uint8Array([1, 2, 3, 4])

    mockFetch(bytes)

    const response = await getFile({
      client: mockClient({
        contentType: 'application/pdf',
        etag: 'storage-1',
        size: 4,
        url: 'blob',
      }),
      collection: collection(),
      prefix: '',
      filename: 'file.pdf',
      prefixQueryParam: 'docs',
      req: mockReq({}),
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('Content-Type')).toBe('application/pdf')
    expect(response.headers.get('Content-Length')).toBe('4')
    expect(response.headers.get('Accept-Ranges')).toBe('bytes')

    const received = new Uint8Array(await response.arrayBuffer())

    expect(received).toEqual(bytes)
  })

  it('should respond 206 with Content-Range for a Range request', async () => {
    const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])

    mockFetch(bytes)

    const response = await getFile({
      client: mockClient({ contentType: 'video/mp4', etag: 'storage-1', size: 10, url: 'blob' }),
      collection: collection(),
      prefix: '',
      filename: 'video.mp4',
      prefixQueryParam: 'docs',
      req: mockReq({ range: 'bytes=4-7' }),
    })

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe('bytes 4-7/10')
    expect(response.headers.get('Content-Length')).toBe('4')

    const received = new Uint8Array(await response.arrayBuffer())

    expect(received).toEqual(new Uint8Array([4, 5, 6, 7]))
  })

  it('should respond 304 when the request ETag matches the stored ETag', async () => {
    mockFetch(new Uint8Array(4))

    const response = await getFile({
      client: mockClient({
        contentType: 'application/pdf',
        etag: 'storage-1',
        size: 4,
        url: 'blob',
      }),
      collection: collection(),
      prefix: '',
      filename: 'file.pdf',
      prefixQueryParam: 'docs',
      req: mockReq({ 'if-none-match': 'storage-1' }),
    })

    expect(response.status).toBe(304)
  })

  it('should apply modifyResponseHeaders from the collection upload config', async () => {
    mockFetch(new Uint8Array(4))

    const response = await getFile({
      client: mockClient({ contentType: 'application/pdf', size: 4, url: 'blob' }),
      collection: collection({
        upload: {
          modifyResponseHeaders: ({ headers }) => {
            headers.set('Cache-Control', 'no-store')
            return headers
          },
        },
      }),
      prefix: '',
      filename: 'file.pdf',
      prefixQueryParam: 'docs',
      req: mockReq({}),
    })

    expect(response.headers.get('Cache-Control')).toBe('no-store')
  })
})
