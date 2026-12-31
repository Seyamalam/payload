import { getRangeRequestInfo } from 'payload/internal'

interface SliceByteStreamArgs {
  body: ReadableStream<Uint8Array>
  length: number
  offset: number
}

export function sliceByteStream({
  body,
  length,
  offset,
}: SliceByteStreamArgs): ReadableStream<Uint8Array> {
  const reader = body.getReader()
  let remainingToSkip = offset
  let remainingToEmit = length

  return new ReadableStream<Uint8Array>({
    cancel(reason) {
      return reader.cancel(reason)
    },
    async pull(controller) {
      while (remainingToEmit > 0) {
        const { done, value } = await reader.read()

        if (done || !value) {
          controller.close()
          return
        }

        let chunk = value

        if (remainingToSkip > 0) {
          if (chunk.byteLength <= remainingToSkip) {
            remainingToSkip -= chunk.byteLength
            continue
          }

          chunk = chunk.slice(remainingToSkip)
          remainingToSkip = 0
        }

        if (chunk.byteLength > remainingToEmit) {
          chunk = chunk.slice(0, remainingToEmit)
        }

        remainingToEmit -= chunk.byteLength
        controller.enqueue(chunk)
        return
      }

      controller.close()
    },
  })
}

interface BuildRangeResponseArgs {
  baseHeaders?: Headers
  body: ReadableStream<Uint8Array>
  fileSize: number
  rangeHeader: null | string
}

export function buildRangeResponse({
  baseHeaders,
  body,
  fileSize,
  rangeHeader,
}: BuildRangeResponseArgs): Response {
  const rangeResult = getRangeRequestInfo({ fileSize, rangeHeader })

  if (rangeResult.type === 'invalid') {
    return new Response(null, {
      headers: new Headers(rangeResult.headers),
      status: rangeResult.status,
    })
  }

  const headers = new Headers(baseHeaders)

  for (const [key, value] of Object.entries(rangeResult.headers)) {
    headers.set(key, value)
  }

  const responseBody =
    rangeResult.type === 'partial'
      ? sliceByteStream({
          body,
          length: rangeResult.rangeEnd - rangeResult.rangeStart + 1,
          offset: rangeResult.rangeStart,
        })
      : body

  return new Response(responseBody, {
    headers,
    status: rangeResult.status,
  })
}
