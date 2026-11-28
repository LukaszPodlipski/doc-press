import type { User } from '#auth-utils'
import { eq } from 'drizzle-orm'
import type { LoginInput } from '../../shared/schemas/auth'
import { useDb } from '../db'
import { users } from '../db/schema'

function toSessionUser({ id, email, firstName, lastName, role, avatarUrl }: User): User {
  return { id, email, firstName, lastName, role, avatarUrl }
}

export async function authenticate({ email, password }: LoginInput): Promise<User> {
  const user = await useDb().query.users.findFirst({ where: eq(users.email, email) })

  if (!user) {
    // hash anyway so the response time doesn't reveal which emails exist
    await hashPassword(password)
    throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' })
  }
  if (!(await verifyPassword(user.passwordHash, password))) {
    throw createError({ statusCode: 401, statusMessage: 'Invalid email or password' })
  }
  if (!user.isActive) {
    throw createError({ statusCode: 403, statusMessage: 'Account is deactivated' })
  }

  return toSessionUser(user)
}

export async function findActiveUser(id: string): Promise<User | undefined> {
  const user = await useDb().query.users.findFirst({
    columns: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      avatarUrl: true,
      isActive: true,
    },
    where: eq(users.id, id),
  })
  if (!user?.isActive) return undefined
  return toSessionUser(user)
}
