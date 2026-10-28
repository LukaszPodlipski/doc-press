import type { H3Event } from 'h3'
import type { Role } from '../../shared/utils/roles'
import { findActiveUser } from '../services/auth.service'

export async function requireRole(event: H3Event, roles: readonly Role[]) {
  const session = await requireUserSession(event)
  const user = await findActiveUser(session.user.id)

  if (!user) {
    await clearUserSession(event)
    throw createError({ statusCode: 401, statusMessage: 'Session is no longer valid' })
  }
  if (!roles.includes(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden' })
  }

  return { ...session, user }
}
