import { asc, eq } from 'drizzle-orm'
import { useDb } from '../db'
import { articles } from '../db/schema'
import { findArticleDetails } from './article.service'

export function listReviewQueue() {
  return useDb().query.articles.findMany({
    columns: { id: true, title: true, updatedAt: true },
    with: {
      doctor: { columns: { id: true, firstName: true, lastName: true, title: true } },
      category: { columns: { id: true, name: true } },
    },
    where: eq(articles.status, 'in_review'),
    orderBy: asc(articles.updatedAt),
  })
}

export async function getArticleForReview(id: string) {
  const article = await findArticleDetails(id)
  if (article.status !== 'in_review') {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }
  return article
}
