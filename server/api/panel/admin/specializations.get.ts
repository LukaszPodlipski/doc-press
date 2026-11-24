import { listSpecializations } from '../../../services/user.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  return listSpecializations()
})
