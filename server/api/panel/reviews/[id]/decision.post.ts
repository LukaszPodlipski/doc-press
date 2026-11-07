import { reviewDecisionSchema } from '../../../../../shared/schemas/review'
import { REVIEWER_ROLES } from '../../../../../shared/utils/article-workflow'
import { reviewArticle } from '../../../../services/article-workflow.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, REVIEWER_ROLES)
  const id = readIdParam(event)
  const input = await readBodyWith(event, reviewDecisionSchema)
  return reviewArticle(user, id, input)
})
