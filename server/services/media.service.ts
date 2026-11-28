import { DeleteObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import sharp from 'sharp'
import { AVATAR_PREFIX } from '../utils/media-keys'

const MEDIA_PATH = '/media/'
const AVATAR_SIZE = 512

async function decodeImage(file: Buffer) {
  try {
    const image = sharp(file, { limitInputPixels: 50_000_000 })
    const { format } = await image.metadata()
    if (format === 'jpeg' || format === 'png' || format === 'webp') return image
  } catch {
    // not an image sharp can read
  }
  throw createError({ statusCode: 422, statusMessage: 'Unsupported image' })
}

export async function storeAvatar(file: Buffer) {
  const image = await decodeImage(file)
  const body = await image
    .rotate()
    .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
    .webp({ quality: 82 })
    .toBuffer()
  const key = `${AVATAR_PREFIX}${crypto.randomUUID()}.webp`
  const { client, bucket } = useS3()
  await client.send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: 'image/webp' }),
  )
  return `${MEDIA_PATH}${key}`
}

export async function deleteMedia(url: string | null) {
  if (!url?.startsWith(`${MEDIA_PATH}${AVATAR_PREFIX}`)) return
  const { client, bucket } = useS3()
  try {
    await client.send(
      new DeleteObjectCommand({ Bucket: bucket, Key: url.slice(MEDIA_PATH.length) }),
    )
  } catch (error) {
    console.warn(`[media] could not delete ${url}`, error)
  }
}
