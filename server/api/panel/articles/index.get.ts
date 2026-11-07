import { listOwnArticles } from '../../../services/article.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['doctor'])
  return listOwnArticles(user)
})
