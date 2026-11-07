import { submitForReview } from '../../../../services/article-workflow.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['doctor'])
  return submitForReview(user, readIdParam(event))
})
