import { listAllArticles } from '../../../../services/article.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  return listAllArticles()
})
