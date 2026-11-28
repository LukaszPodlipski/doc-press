import { ownProfileSchema } from '../../../../shared/schemas/user'
import { ROLES } from '../../../../shared/utils/roles'
import { updateOwnProfile } from '../../../services/profile.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ROLES)
  return updateOwnProfile(user, await readBodyWith(event, ownProfileSchema))
})
