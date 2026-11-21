import { articleSchema } from '../../../../../shared/schemas/article'
import { updateAnyArticle } from '../../../../services/article.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const id = readIdParam(event)
  const input = await readBodyWith(event, articleSchema)
  return updateAnyArticle(id, input)
})
