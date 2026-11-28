import { ROLES } from '../../../../shared/utils/roles'
import { removeAvatar } from '../../../services/profile.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ROLES)
  return removeAvatar(user.id)
})
