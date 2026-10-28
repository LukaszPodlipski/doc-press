import { z } from 'zod'

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Podaj poprawny adres e-mail' })),
  password: z.string().min(1, { error: 'Podaj hasło' }),
})

export type LoginInput = z.infer<typeof loginSchema>
