import { deleteAnyArticle } from '../../../../services/article.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  await deleteAnyArticle(readIdParam(event))
  setResponseStatus(event, 204)
})
