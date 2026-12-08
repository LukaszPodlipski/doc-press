import { deleteUser } from '../../../../services/user.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['admin'])
  await deleteUser(user, readIdParam(event))
  setResponseStatus(event, 204)
})
