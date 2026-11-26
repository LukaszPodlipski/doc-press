import { z } from 'zod'

export const PUBLIC_PAGE_SIZE = 12

// public URLs are typed by hand, so a bad parameter falls back instead of failing the page
export const publicArticleQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
  limit: z.coerce.number().int().min(1).max(48).catch(PUBLIC_PAGE_SIZE),
  category: z.string().trim().min(1).max(200).optional().catch(undefined),
  doctor: z.uuid().optional().catch(undefined),
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .catch(undefined)
    .transform((value) => value || undefined),
})

export type PublicArticleQuery = z.output<typeof publicArticleQuerySchema>
