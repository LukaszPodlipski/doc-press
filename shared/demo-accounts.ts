// Fixed accounts created by `pnpm db:seed`
export const DEMO_PASSWORD = 'Demo1234!'

export const demoAccounts = {
  admin: { email: 'admin@demo.local', role: 'admin', firstName: 'Joanna', lastName: 'Wiśniewska' },
  doctor: { email: 'lekarz@demo.local', role: 'doctor', firstName: 'Anna', lastName: 'Nowicka' },
  otherDoctor: {
    email: 'lekarz2@demo.local',
    role: 'doctor',
    firstName: 'Piotr',
    lastName: 'Zieliński',
  },
  reviewer: {
    email: 'recenzent@demo.local',
    role: 'reviewer',
    firstName: 'Krzysztof',
    lastName: 'Mazur',
  },
  inactiveDoctor: {
    email: 'nieaktywny@demo.local',
    role: 'doctor',
    firstName: 'Marek',
    lastName: 'Kowalczyk',
  },
} as const

export type DemoAccount = keyof typeof demoAccounts
