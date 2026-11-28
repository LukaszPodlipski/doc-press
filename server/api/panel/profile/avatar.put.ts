import { ROLES } from '../../../../shared/utils/roles'
import { replaceAvatar } from '../../../services/profile.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ROLES)
  return replaceAvatar(user.id, await readImageFile(event))
})
