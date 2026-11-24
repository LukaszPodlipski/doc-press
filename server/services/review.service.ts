import { asc, eq } from 'drizzle-orm'
import { useDb } from '../db'
import { articles } from '../db/schema'
import { authorQuery, findArticleDetails, toAuthor } from './article.service'

export async function listReviewQueue() {
  const rows = await useDb().query.articles.findMany({
    columns: { id: true, title: true, updatedAt: true },
    with: {
      doctor: authorQuery,
      category: { columns: { id: true, name: true } },
      reviews: { columns: { id: true }, limit: 1 },
    },
    where: eq(articles.status, 'in_review'),
    orderBy: asc(articles.updatedAt),
  })
  return rows.map(({ reviews, doctor, ...article }) => ({
    ...article,
    doctor: toAuthor(doctor),
    resubmitted: reviews.length > 0,
  }))
}

export async function getArticleForReview(id: string) {
  const article = await findArticleDetails(id)
  if (article.status !== 'in_review') {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }
  return article
}
