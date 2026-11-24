import { userStatusSchema } from '../../../../../shared/schemas/user'
import { setUserActive } from '../../../../services/user.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['admin'])
  const id = readIdParam(event)
  const { isActive } = await readBodyWith(event, userStatusSchema)
  return setUserActive(user, id, isActive)
})
