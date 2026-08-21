import { describe, expect, it } from 'vitest'

import { buildRangeResponse, sliceByteStream } from './range.js'

function streamFromChunks(chunks: Array<Uint8Array>): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk)
      }
      controller.close()
    },
  })
}

async function readAll(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader()
  const chunks: Array<Uint8Array> = []
  let totalLength = 0

  while (true) {
    const { done, value } = await reader.read()

    if (done || !value) {
      break
    }

    chunks.push(value)
    totalLength += value.byteLength
  }

  const result = new Uint8Array(totalLength)
  let offset = 0

  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.byteLength
  }

  return result
}

describe('sliceByteStream', () => {
  it('should return the full stream when offset is 0 and length covers all bytes', async () => {
    const source = [new Uint8Array([1, 2, 3]), new Uint8Array([4, 5])]

    const sliced = sliceByteStream({
      body: streamFromChunks(source),
      length: 5,
      offset: 0,
    })

    await expect(readAll(sliced)).resolves.toEqual(new Uint8Array([1, 2, 3, 4, 5]))
  })

  it('should skip bytes within the first chunk', async () => {
    const sliced = sliceByteStream({
      body: streamFromChunks([new Uint8Array([1, 2, 3, 4, 5])]),
      length: 3,
      offset: 2,
    })

    await expect(readAll(sliced)).resolves.toEqual(new Uint8Array([3, 4, 5]))
  })

  it('should skip across multiple chunks', async () => {
    const sliced = sliceByteStream({
      body: streamFromChunks([new Uint8Array([1, 2]), new Uint8Array([3, 4]), new Uint8Array([5])]),
      length: 2,
      offset: 2,
    })

    await expect(readAll(sliced)).resolves.toEqual(new Uint8Array([3, 4]))
  })

  it('should truncate to length when more bytes remain', async () => {
    const sliced = sliceByteStream({
      body: streamFromChunks([new Uint8Array([1, 2, 3, 4, 5, 6])]),
      length: 3,
      offset: 1,
    })

    await expect(readAll(sliced)).resolves.toEqual(new Uint8Array([2, 3, 4]))
  })

  it('should emit an empty stream when offset is beyond the content', async () => {
    const sliced = sliceByteStream({
      body: streamFromChunks([new Uint8Array([1, 2])]),
      length: 2,
      offset: 10,
    })

    await expect(readAll(sliced)).resolves.toEqual(new Uint8Array([]))
  })
})

describe('buildRangeResponse', () => {
  const fileSize = 10

  it('should respond 200 with Accept-Ranges and Content-Length when no Range header is present', async () => {
    const response = await buildRangeResponse({
      body: streamFromChunks([new Uint8Array(10)]),
      fileSize,
      rangeHeader: null,
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('Accept-Ranges')).toBe('bytes')
    expect(response.headers.get('Content-Length')).toBe('10')
    expect((await readAll(response.body as ReadableStream<Uint8Array>)).byteLength).toBe(10)
  })

  it('should respond 206 with Content-Range for a bounded range', async () => {
    const body = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])

    const response = await buildRangeResponse({
      body: streamFromChunks([body]),
      fileSize,
      rangeHeader: 'bytes=2-5',
    })

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe('bytes 2-5/10')
    expect(response.headers.get('Content-Length')).toBe('4')
    await expect(readAll(response.body as ReadableStream<Uint8Array>)).resolves.toEqual(
      new Uint8Array([2, 3, 4, 5]),
    )
  })

  it('should support suffix ranges (bytes=-N)', async () => {
    const body = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])

    const response = await buildRangeResponse({
      body: streamFromChunks([body]),
      fileSize,
      rangeHeader: 'bytes=-3',
    })

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe('bytes 7-9/10')
    expect(response.headers.get('Content-Length')).toBe('3')
    await expect(readAll(response.body as ReadableStream<Uint8Array>)).resolves.toEqual(
      new Uint8Array([7, 8, 9]),
    )
  })

  it('should support open-ended ranges (bytes=N-)', async () => {
    const body = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])

    const response = await buildRangeResponse({
      body: streamFromChunks([body]),
      fileSize,
      rangeHeader: 'bytes=8-',
    })

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe('bytes 8-9/10')
    expect(response.headers.get('Content-Length')).toBe('2')
    await expect(readAll(response.body as ReadableStream<Uint8Array>)).resolves.toEqual(
      new Uint8Array([8, 9]),
    )
  })

  it('should clamp an end beyond the file size', async () => {
    const response = await buildRangeResponse({
      body: streamFromChunks([new Uint8Array(10)]),
      fileSize,
      rangeHeader: 'bytes=5-100',
    })

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Range')).toBe('bytes 5-9/10')
    expect(response.headers.get('Content-Length')).toBe('5')
  })

  it('should respond 416 with Content-Range bytes */size for an unsatisfiable range', async () => {
    const response = await buildRangeResponse({
      body: streamFromChunks([new Uint8Array(10)]),
      fileSize,
      rangeHeader: 'bytes=10-20',
    })

    expect(response.status).toBe(416)
    expect(response.headers.get('Content-Range')).toBe('bytes */10')
  })

  it('should respond 416 for a malformed range', async () => {
    const response = await buildRangeResponse({
      body: streamFromChunks([new Uint8Array(10)]),
      fileSize,
      rangeHeader: 'bytes=5-2',
    })

    expect(response.status).toBe(416)
    expect(response.headers.get('Content-Range')).toBe('bytes */10')
  })

  it('should merge base headers without overriding range headers', async () => {
    const baseHeaders = new Headers({ 'Content-Type': 'application/pdf' })

    const response = await buildRangeResponse({
      baseHeaders,
      body: streamFromChunks([new Uint8Array(10)]),
      fileSize,
      rangeHeader: 'bytes=0-4',
    })

    expect(response.status).toBe(206)
    expect(response.headers.get('Content-Type')).toBe('application/pdf')
    expect(response.headers.get('Content-Length')).toBe('5')
  })
})
