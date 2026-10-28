export const ROLES = ['admin', 'doctor', 'reviewer'] as const

export type Role = (typeof ROLES)[number]
