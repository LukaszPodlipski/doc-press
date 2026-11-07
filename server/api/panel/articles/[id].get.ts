import { getOwnArticle } from '../../../services/article.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['doctor'])
  return getOwnArticle(user, readIdParam(event))
})
