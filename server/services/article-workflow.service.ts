import type { User } from '#auth-utils'
import { eq } from 'drizzle-orm'
import type { ReviewDecisionInput } from '../../shared/schemas/review'
import {
  actionRole,
  nextStatus,
  type ArticleStatus,
  type WorkflowAction,
} from '../../shared/utils/article-workflow'
import { useDb } from '../db'
import { articles, reviews } from '../db/schema'
import { lockArticle, lockOwnArticle } from './article.service'

function assertRole(actor: User, action: WorkflowAction) {
  if (actor.role !== actionRole(action)) {
    throw createError({
      statusCode: 403,
      statusMessage: `Only a ${actionRole(action)} can ${action}`,
    })
  }
}

function targetStatus(status: ArticleStatus, action: WorkflowAction) {
  const next = nextStatus(status, action)
  if (!next) {
    throw createError({
      statusCode: 409,
      statusMessage: `Cannot ${action} an article in ${status}`,
    })
  }
  return next
}

export async function submitForReview(actor: User, articleId: string) {
  assertRole(actor, 'submit')

  return useDb().transaction(async (tx) => {
    const article = await lockOwnArticle(tx, actor, articleId)

    const [updated] = await tx
      .update(articles)
      .set({ status: targetStatus(article.status, 'submit') })
      .where(eq(articles.id, articleId))
      .returning()
    return updated!
  })
}

export async function reviewArticle(actor: User, articleId: string, input: ReviewDecisionInput) {
  const action = input.decision === 'approved' ? 'approve' : 'reject'
  assertRole(actor, action)

  const comment = input.comment?.trim() || null
  if (action === 'reject' && !comment) {
    throw createError({ statusCode: 422, statusMessage: 'A rejection needs a comment' })
  }

  return useDb().transaction(async (tx) => {
    const article = await lockArticle(tx, articleId)
    const status = targetStatus(article.status, action)
    const now = new Date()

    const [updated] = await tx
      .update(articles)
      .set({ status, ...(action === 'approve' && { publishedAt: now }) })
      .where(eq(articles.id, articleId))
      .returning()
    const [review] = await tx
      .insert(reviews)
      .values({
        articleId,
        reviewerId: actor.id,
        decision: input.decision,
        comment,
        createdAt: now,
      })
      .returning()

    return { article: updated!, review: review! }
  })
}
