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
import { articles, doctorProfiles, reviews } from '../db/schema'

type Tx = Parameters<Parameters<ReturnType<typeof useDb>['transaction']>[0]>[0]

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

// lock: two reviewers deciding at once must not both pass the status check
async function lockArticle(tx: Tx, id: string) {
  const [article] = await tx.select().from(articles).where(eq(articles.id, id)).for('update')
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }
  return article
}

export async function submitForReview(actor: User, articleId: string) {
  assertRole(actor, 'submit')

  return useDb().transaction(async (tx) => {
    const article = await lockArticle(tx, articleId)
    const profile = await tx.query.doctorProfiles.findFirst({
      columns: { id: true },
      where: eq(doctorProfiles.userId, actor.id),
    })
    if (article.doctorId !== profile?.id) {
      throw createError({ statusCode: 403, statusMessage: 'Not your article' })
    }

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
