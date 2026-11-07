import type { JSONContent } from '@tiptap/vue-3'
import { z } from 'zod'

export const articleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, { error: 'Tytuł musi mieć co najmniej 3 znaki' })
    .max(200, { error: 'Tytuł może mieć najwyżej 200 znaków' }),
  categoryId: z.uuid({ error: 'Wybierz kategorię' }),
  tagIds: z
    .array(z.uuid())
    .default([])
    .transform((ids) => [...new Set(ids)]),
  content: z.custom<JSONContent>(
    (value) => typeof value === 'object' && value !== null && (value as JSONContent).type === 'doc',
    { error: 'Nieprawidłowa treść artykułu' },
  ),
})

export type ArticleInput = z.output<typeof articleSchema>
