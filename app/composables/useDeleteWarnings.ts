import type { ArticleStatus } from '#shared/utils/article-workflow'
import type { Role } from '#shared/utils/roles'

export function useDeleteWarnings() {
  const { t } = useI18n()

  function articleDeleteWarning(article: {
    title: string
    status: ArticleStatus
    reviewed: boolean
  }) {
    return [
      t('article.deleteWarning', { title: article.title }),
      article.status === 'published' && t('article.deleteWarningPublished'),
      article.reviewed && t('article.deleteWarningReviews'),
    ]
      .filter(Boolean)
      .join(' ')
  }

  function accountDeleteWarning(name: string, role: Role) {
    return role === 'doctor'
      ? t('account.deleteDoctorWarning', { name })
      : t('account.deleteWarning', { name })
  }

  return { articleDeleteWarning, accountDeleteWarning }
}
