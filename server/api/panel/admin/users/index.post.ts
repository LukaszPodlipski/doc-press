import { createUserSchema } from '../../../../../shared/schemas/user'
import { createUser } from '../../../../services/user.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const input = await readBodyWith(event, createUserSchema)
  setResponseStatus(event, 201)
  return createUser(input)
})
