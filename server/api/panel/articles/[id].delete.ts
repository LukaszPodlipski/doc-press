import { deleteDraft } from '../../../services/article.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['doctor'])
  await deleteDraft(user, readIdParam(event))
  setResponseStatus(event, 204)
})
