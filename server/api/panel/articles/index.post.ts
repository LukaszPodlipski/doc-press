import { articleSchema } from '../../../../shared/schemas/article'
import { createDraft } from '../../../services/article.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['doctor'])
  const input = await readBodyWith(event, articleSchema)
  setResponseStatus(event, 201)
  return createDraft(user, input)
})
