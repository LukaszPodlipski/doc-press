import type { ArticleStatus } from '#shared/utils/article-workflow'

export function articleDeleteWarning(article: {
  title: string
  status: ArticleStatus
  reviewed: boolean
}) {
  const live = article.status === 'published' ? ' Zniknie też ze strony publicznej.' : ''
  const history = article.reviewed ? ' Razem z nim zniknie historia recenzji.' : ''
  return `„${article.title}” zostanie usunięty na stałe.${live}${history}`
}
