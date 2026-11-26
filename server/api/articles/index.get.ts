import { publicArticleQuerySchema } from '../../../shared/schemas/public'
import { listPublishedArticles } from '../../services/public.service'

export default defineEventHandler(async (event) => {
  const query = await getValidatedQuery(event, publicArticleQuerySchema.parse)
  return listPublishedArticles(query)
})
