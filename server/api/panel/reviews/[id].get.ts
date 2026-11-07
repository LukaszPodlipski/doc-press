import { REVIEWER_ROLES } from '../../../../shared/utils/article-workflow'
import { getArticleForReview } from '../../../services/review.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, REVIEWER_ROLES)
  return getArticleForReview(readIdParam(event))
})
