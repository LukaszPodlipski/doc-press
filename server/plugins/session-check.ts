import { findActiveUser } from '../services/auth.service'

export default defineNitroPlugin(() => {
  sessionHooks.hook('fetch', async (session, event) => {
    if (!session.user) return

    const user = await findActiveUser(session.user.id)
    if (!user) {
      await clearUserSession(event)
      throw createError({ statusCode: 401, statusMessage: 'Session is no longer valid' })
    }
    session.user = user
  })
})
