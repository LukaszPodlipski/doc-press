import type { Role } from '../utils/roles'

declare module '#auth-utils' {
  interface User {
    id: string
    email: string
    firstName: string
    lastName: string
    role: Role
    avatarUrl: string | null
  }
}

export {}
