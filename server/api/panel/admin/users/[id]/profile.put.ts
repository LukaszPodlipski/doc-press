import { accountNameSchema, doctorProfileUpdateSchema } from '../../../../../../shared/schemas/user'
import { getUserProfile, updateUserProfile } from '../../../../../services/profile.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const id = readIdParam(event)
  const { role } = await getUserProfile(id)
  const input = await readBodyWith(
    event,
    role === 'doctor' ? doctorProfileUpdateSchema : accountNameSchema,
  )
  return updateUserProfile(id, input)
})
