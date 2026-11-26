import { z } from 'zod'

export const LANDING_TITLE_MAX = 120
export const LANDING_DESCRIPTION_MAX = 300

export const DEFAULT_LANDING = {
  title: 'Artykuły o zdrowiu pisane przez lekarzy',
  description: 'Szukaj według tematu lub kategorii.',
}

export const landingPageSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, { error: 'Podaj tytuł strony głównej' })
    .max(LANDING_TITLE_MAX, { error: `Tytuł może mieć najwyżej ${LANDING_TITLE_MAX} znaków` }),
  description: z
    .string()
    .trim()
    .min(3, { error: 'Podaj opis strony głównej' })
    .max(LANDING_DESCRIPTION_MAX, {
      error: `Opis może mieć najwyżej ${LANDING_DESCRIPTION_MAX} znaków`,
    }),
})

export type LandingPageInput = z.output<typeof landingPageSchema>
