export const ROLES = ['admin', 'doctor', 'reviewer'] as const

export type Role = (typeof ROLES)[number]

export const PANEL_HOME: Record<Role, string> = {
  admin: '/panel/admin/articles',
  doctor: '/panel/articles',
  reviewer: '/panel/reviews',
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  doctor: 'Lekarz',
  reviewer: 'Recenzent',
}
