import { z } from 'zod'

export const reviewDecisionSchema = z.discriminatedUnion('decision', [
  z.object({
    decision: z.literal('approved'),
    comment: z.string().trim().optional(),
  }),
  z.object({
    decision: z.literal('rejected'),
    comment: z.string().trim().min(1, { error: 'Napisz, co lekarz ma poprawić' }),
  }),
])

export type ReviewDecisionInput = z.infer<typeof reviewDecisionSchema>
