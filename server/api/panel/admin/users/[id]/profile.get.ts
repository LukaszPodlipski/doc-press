import { getUserProfile } from '../../../../../services/profile.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  return getUserProfile(readIdParam(event))
})
