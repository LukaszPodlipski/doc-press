import { removeAvatar } from '../../../../../services/profile.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  return removeAvatar(readIdParam(event))
})
