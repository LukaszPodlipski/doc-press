import { getPublishedArticle } from '../../services/public.service'

export default defineEventHandler((event) => {
  return getPublishedArticle(getRouterParam(event, 'slug')!)
})
