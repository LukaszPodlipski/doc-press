import type { H3Event } from 'h3'
import type { z } from 'zod'

export async function readBodyWith<T extends z.ZodType>(
  event: H3Event,
  schema: T,
): Promise<z.output<T>> {
  const result = schema.safeParse(await readBody(event))
  if (!result.success) {
    throw createError({
      statusCode: 422,
      statusMessage: 'Validation failed',
      data: { issues: result.error.issues },
    })
  }
  return result.data
}
