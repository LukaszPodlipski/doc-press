import { CreateBucketCommand, HeadBucketCommand } from '@aws-sdk/client-s3'

// Creates the media bucket on startup, so a fresh `docker compose up` needs no manual setup.
export default defineNitroPlugin(async () => {
  const { client, bucket } = useS3()
  if (!bucket) return

  try {
    await client.send(new HeadBucketCommand({ Bucket: bucket }))
  } catch {
    try {
      await client.send(new CreateBucketCommand({ Bucket: bucket }))
      console.info(`[s3] created bucket "${bucket}"`)
    } catch (error) {
      console.warn(`[s3] bucket "${bucket}" is not available:`, (error as Error).message)
    }
  }
})
