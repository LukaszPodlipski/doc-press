import { articleSchema } from '../../../../shared/schemas/article'
import { updateDraft } from '../../../services/article.service'

export default defineEventHandler(async (event) => {
  const { user } = await requireRole(event, ['doctor'])
  const id = readIdParam(event)
  const input = await readBodyWith(event, articleSchema)
  return updateDraft(user, id, input)
})
