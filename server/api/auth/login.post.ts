import { loginSchema } from '../../../shared/schemas/auth'
import { authenticate } from '../../services/auth.service'

export default defineEventHandler(async (event) => {
  const credentials = await readBodyWith(event, loginSchema)
  const user = await authenticate(credentials)
  await replaceUserSession(event, { user, loggedInAt: Date.now() })
  return user
})
