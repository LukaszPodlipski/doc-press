import type { H3Event } from 'h3'
import { AVATAR_MAX_BYTES } from '../../shared/schemas/media'

const tooLarge = () => createError({ statusCode: 413, statusMessage: 'File too large' })

export async function readImageFile(event: H3Event) {
  if (Number(getRequestHeader(event, 'content-length')) > AVATAR_MAX_BYTES + 64 * 1024) {
    throw tooLarge()
  }
  const parts = await readMultipartFormData(event)
  const file = parts?.find((part) => part.name === 'file' && part.filename)
  if (!file) {
    throw createError({ statusCode: 422, statusMessage: 'File is missing' })
  }
  if (file.data.length > AVATAR_MAX_BYTES) throw tooLarge()
  return file.data
}
