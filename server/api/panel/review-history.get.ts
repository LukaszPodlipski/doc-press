import { REVIEWER_ROLES } from '../../../shared/utils/article-workflow'
import { listOwnReviews } from '../../services/review.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, REVIEWER_ROLES)
  return listOwnReviews(user.id)
})
