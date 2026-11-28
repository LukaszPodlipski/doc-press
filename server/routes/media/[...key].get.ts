import { GetObjectCommand, NoSuchKey } from '@aws-sdk/client-s3'
import { MEDIA_PREFIXES } from '../../utils/media-keys'

// Streams media from the private S3 bucket, so @nuxt/image can use plain /media/... paths.
export default defineEventHandler(async (event) => {
  const key = getRouterParam(event, 'key')
  if (!key || !MEDIA_PREFIXES.some((prefix) => key.startsWith(prefix))) {
    throw createError({ statusCode: 404, statusMessage: 'Not Found' })
  }

  const { client, bucket } = useS3()
  try {
    const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }))
    if (object.ContentType) setHeader(event, 'content-type', object.ContentType)
    setHeader(event, 'cache-control', 'public, max-age=31536000, immutable')
    return object.Body?.transformToWebStream()
  } catch (error) {
    if (error instanceof NoSuchKey) {
      throw createError({ statusCode: 404, statusMessage: 'Not Found' })
    }
    throw error
  }
})
