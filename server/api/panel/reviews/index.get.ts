import { REVIEWER_ROLES } from '../../../../shared/utils/article-workflow'
import { listReviewQueue } from '../../../services/review.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, REVIEWER_ROLES)
  return listReviewQueue()
})
