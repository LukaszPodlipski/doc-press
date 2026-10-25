// Fixed accounts created by `pnpm db:seed`
export const DEMO_PASSWORD = 'Demo1234!'

export const demoAccounts = {
  admin: { email: 'admin@demo.local', role: 'admin' },
  doctor: { email: 'lekarz@demo.local', role: 'doctor' },
  otherDoctor: { email: 'lekarz2@demo.local', role: 'doctor' },
  reviewer: { email: 'recenzent@demo.local', role: 'reviewer' },
  inactiveDoctor: { email: 'nieaktywny@demo.local', role: 'doctor' },
} as const

export type DemoAccount = keyof typeof demoAccounts
