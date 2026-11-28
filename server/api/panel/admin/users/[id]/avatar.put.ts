import { replaceAvatar } from '../../../../../services/profile.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const id = readIdParam(event)
  return replaceAvatar(id, await readImageFile(event))
})
