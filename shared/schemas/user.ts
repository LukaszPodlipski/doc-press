import { z } from 'zod'
import { isValidPwz } from '../utils/pwz'

const optionalText = (max: number, error: string) =>
  z
    .string()
    .trim()
    .max(max, { error })
    .nullish()
    .transform((value) => value || null)

const account = {
  firstName: z
    .string()
    .trim()
    .min(2, { error: 'Podaj imię' })
    .max(60, { error: 'Imię może mieć najwyżej 60 znaków' }),
  lastName: z
    .string()
    .trim()
    .min(2, { error: 'Podaj nazwisko' })
    .max(80, { error: 'Nazwisko może mieć najwyżej 80 znaków' }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: 'Podaj poprawny adres e-mail' })),
  password: z
    .string()
    .min(8, { error: 'Hasło musi mieć co najmniej 8 znaków' })
    .max(128, { error: 'Hasło może mieć najwyżej 128 znaków' }),
}

export const doctorProfileSchema = z.object({
  title: optionalText(40, 'Tytuł może mieć najwyżej 40 znaków'),
  pwzNumber: z
    .string()
    .trim()
    .refine(isValidPwz, { error: 'Numer PWZ ma 7 cyfr i poprawną cyfrę kontrolną' }),
  bio: optionalText(2000, 'Bio może mieć najwyżej 2000 znaków'),
  specializationIds: z
    .array(z.uuid())
    .min(1, { error: 'Wybierz co najmniej jedną specjalizację' })
    .transform((ids) => [...new Set(ids)]),
})

export const createUserSchema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('reviewer'), ...account }),
  z.object({ role: z.literal('doctor'), ...account, ...doctorProfileSchema.shape }),
])

export const accountNameSchema = z.object({
  firstName: account.firstName,
  lastName: account.lastName,
})

export const doctorProfileUpdateSchema = doctorProfileSchema.extend(accountNameSchema.shape)

export const ownProfileSchema = accountNameSchema.extend({
  bio: optionalText(2000, 'Bio może mieć najwyżej 2000 znaków'),
})

export const userStatusSchema = z.object({ isActive: z.boolean() })

export type CreateUserInput = z.output<typeof createUserSchema>
export type DoctorProfileInput = z.output<typeof doctorProfileSchema>
export type DoctorProfileUpdateInput = z.output<typeof doctorProfileUpdateSchema>
export type AccountNameInput = z.output<typeof accountNameSchema>
export type OwnProfileInput = z.output<typeof ownProfileSchema>
