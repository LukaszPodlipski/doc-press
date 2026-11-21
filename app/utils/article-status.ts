import type { ArticleStatus } from '#shared/utils/article-workflow'

export const ARTICLE_STATUS_GROUPS: Record<ArticleStatus, string> = {
  draft: 'Szkice',
  rejected: 'Do poprawy',
  in_review: 'W recenzji',
  published: 'Opublikowane',
}
