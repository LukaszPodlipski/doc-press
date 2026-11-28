import { ROLES } from '../../../../shared/utils/roles'
import { getUserProfile } from '../../../services/profile.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ROLES)
  return getUserProfile(user.id)
})
