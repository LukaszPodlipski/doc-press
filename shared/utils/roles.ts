export const ROLES = ['admin', 'doctor', 'reviewer'] as const

export type Role = (typeof ROLES)[number]

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  doctor: 'Lekarz',
  reviewer: 'Recenzent',
}
