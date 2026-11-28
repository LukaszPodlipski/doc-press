import type { H3Event } from 'h3'
import { AVATAR_MAX_BYTES } from '../../shared/schemas/media'

const OVERHEAD_BYTES = 64 * 1024

const tooLarge = () => createError({ statusCode: 413, statusMessage: 'File too large' })

async function readLimitedBody(event: H3Event) {
  const limit = AVATAR_MAX_BYTES + OVERHEAD_BYTES
  if (Number(getRequestHeader(event, 'content-length')) > limit) throw tooLarge()

  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of event.node.req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > limit) {
      setResponseHeader(event, 'connection', 'close')
      throw tooLarge()
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export async function readImageFile(event: H3Event) {
  const contentType = getRequestHeader(event, 'content-type') ?? ''
  if (!contentType.startsWith('multipart/form-data')) {
    throw createError({ statusCode: 422, statusMessage: 'File is missing' })
  }

  const body = await readLimitedBody(event)
  let file: FormDataEntryValue | null = null
  try {
    const form = await new Response(new Uint8Array(body), {
      headers: { 'content-type': contentType },
    }).formData()
    file = form.get('file')
  } catch {
    // malformed multipart body
  }
  if (!(file instanceof File)) {
    throw createError({ statusCode: 422, statusMessage: 'File is missing' })
  }
  if (file.size > AVATAR_MAX_BYTES) throw tooLarge()
  return Buffer.from(await file.arrayBuffer())
}
