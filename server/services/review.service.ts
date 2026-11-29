import { asc, desc, eq } from 'drizzle-orm'
import { useDb } from '../db'
import { articles, reviews } from '../db/schema'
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

export async function listOwnReviews(reviewerId: string) {
  const rows = await useDb().query.reviews.findMany({
    columns: { id: true, decision: true, comment: true, createdAt: true },
    with: {
      article: {
        columns: { id: true, title: true, slug: true, status: true },
        with: {
          doctor: authorQuery,
          category: { columns: { id: true, name: true } },
        },
      },
    },
    where: eq(reviews.reviewerId, reviewerId),
    orderBy: desc(reviews.createdAt),
  })
  return rows.map(({ article: { doctor, ...article }, ...review }) => ({
    ...review,
    article: { ...article, doctor: toAuthor(doctor) },
  }))
}

export async function getArticleForReview(id: string) {
  const article = await findArticleDetails(id)
  if (article.status !== 'in_review') {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }
  return article
}
