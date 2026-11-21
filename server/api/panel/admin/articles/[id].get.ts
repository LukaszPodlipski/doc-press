import { findArticleDetails } from '../../../../services/article.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  return findArticleDetails(readIdParam(event))
})
