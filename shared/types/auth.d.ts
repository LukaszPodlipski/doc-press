import type { Role } from '../utils/roles'

declare module '#auth-utils' {
  interface User {
    id: string
    email: string
    role: Role
  }
}

export {}
