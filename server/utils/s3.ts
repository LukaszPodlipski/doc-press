import { S3Client } from '@aws-sdk/client-s3'

let client: S3Client | undefined

export function useS3() {
  const { s3 } = useRuntimeConfig()
  if (!client) {
    client = new S3Client({
      endpoint: s3.endpoint,
      region: s3.region,
      credentials: {
        accessKeyId: s3.accessKeyId,
        secretAccessKey: s3.secretAccessKey,
      },
      // RustFS (and other self-hosted S3 servers) need path-style URLs.
      forcePathStyle: true,
    })
  }
  return { client, bucket: s3.bucket }
}
