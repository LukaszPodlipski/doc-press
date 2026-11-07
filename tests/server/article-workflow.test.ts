// Runs the workflow service against the seeded database (`pnpm db:seed --reset`).
import type { User } from '#auth-utils'
import { asc, eq, inArray } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import type { ArticleStatus } from '../../shared/utils/article-workflow'
import * as schema from '../../server/db/schema'

try {
  process.loadEnvFile()
} catch {
  // no .env file: rely on the environment
}

const client = postgres(process.env.NUXT_DATABASE_URL!, { max: 4, onnotice: () => {} })
const db = drizzle(client, { schema, casing: 'snake_case' })

vi.mock('../../server/db', () => ({ useDb: () => db }))
vi.stubGlobal('createError', (input: { statusCode: number; statusMessage: string }) =>
  Object.assign(new Error(input.statusMessage), input),
)

const { reviewArticle, submitForReview } =
  await import('../../server/services/article-workflow.service')

const actors = {} as Record<DemoAccount, User>
let categoryId: string
const created: string[] = []

beforeAll(async () => {
  const rows = await db.query.users.findMany({
    columns: { id: true, email: true, role: true },
  })
  for (const [account, { email }] of Object.entries(demoAccounts)) {
    const user = rows.find((row) => row.email === email)!
    actors[account as DemoAccount] = { id: user.id, email: user.email, role: user.role }
  }
  categoryId = (await db.query.articleCategories.findFirst({ columns: { id: true } }))!.id
})

afterAll(async () => {
  if (created.length) {
    await db.delete(schema.reviews).where(inArray(schema.reviews.articleId, created))
    await db.delete(schema.articles).where(inArray(schema.articles.id, created))
  }
  await client.end()
})

async function createArticle(owner: DemoAccount, status: ArticleStatus = 'draft') {
  const profile = await db.query.doctorProfiles.findFirst({
    columns: { id: true },
    where: eq(schema.doctorProfiles.userId, actors[owner].id),
  })
  const slug = `workflow-test-${crypto.randomUUID()}`
  const [article] = await db
    .insert(schema.articles)
    .values({
      doctorId: profile!.id,
      categoryId,
      title: slug,
      slug,
      content: { type: 'doc', content: [] },
      status,
    })
    .returning()
  created.push(article!.id)
  return article!
}

function reviewsOf(articleId: string) {
  return db.query.reviews.findMany({
    where: eq(schema.reviews.articleId, articleId),
    orderBy: asc(schema.reviews.createdAt),
  })
}

describe('submitForReview', () => {
  it('FR2: a doctor sends their draft to review', async () => {
    const article = await createArticle('doctor')

    const updated = await submitForReview(actors.doctor, article.id)

    expect(updated.status).toBe('in_review')
  })

  it('FR4: a doctor resubmits a rejected article', async () => {
    const article = await createArticle('doctor', 'rejected')

    const updated = await submitForReview(actors.doctor, article.id)

    expect(updated.status).toBe('in_review')
  })

  it("NFR3: a doctor cannot submit another doctor's article", async () => {
    const article = await createArticle('otherDoctor')

    await expect(submitForReview(actors.doctor, article.id)).rejects.toMatchObject({
      statusCode: 403,
    })
  })

  it('NFR3: only a doctor can submit', async () => {
    const article = await createArticle('doctor')

    for (const actor of [actors.reviewer, actors.admin]) {
      await expect(submitForReview(actor, article.id)).rejects.toMatchObject({ statusCode: 403 })
    }
  })

  it.each(['in_review', 'published'] as const)(
    'NFR4: an article in %s cannot be submitted again',
    async (status) => {
      const article = await createArticle('doctor', status)

      await expect(submitForReview(actors.doctor, article.id)).rejects.toMatchObject({
        statusCode: 409,
      })
    },
  )

  it('FR2: an unknown article gives 404', async () => {
    await expect(submitForReview(actors.doctor, crypto.randomUUID())).rejects.toMatchObject({
      statusCode: 404,
    })
  })
})

describe('reviewArticle', () => {
  it('FR3: a reviewer approves an article and it is published', async () => {
    const article = await createArticle('doctor', 'in_review')

    const { article: updated, review } = await reviewArticle(actors.reviewer, article.id, {
      decision: 'approved',
    })

    expect(updated.status).toBe('published')
    expect(updated.publishedAt).toBeInstanceOf(Date)
    expect(review).toMatchObject({
      reviewerId: actors.reviewer.id,
      decision: 'approved',
      comment: null,
    })
  })

  it('FR4: a reviewer rejects with a comment and the article goes back to the doctor', async () => {
    const article = await createArticle('doctor', 'in_review')

    const { article: updated, review } = await reviewArticle(actors.reviewer, article.id, {
      decision: 'rejected',
      comment: 'Brakuje źródeł.',
    })

    expect(updated.status).toBe('rejected')
    expect(updated.publishedAt).toBeNull()
    expect(review.comment).toBe('Brakuje źródeł.')
  })

  it('FR3: a rejection without a comment is refused and nothing changes', async () => {
    const article = await createArticle('doctor', 'in_review')

    await expect(
      reviewArticle(actors.reviewer, article.id, { decision: 'rejected', comment: '   ' }),
    ).rejects.toMatchObject({ statusCode: 422 })

    const stored = await db.query.articles.findFirst({ where: eq(schema.articles.id, article.id) })
    expect(stored!.status).toBe('in_review')
    expect(await reviewsOf(article.id)).toEqual([])
  })

  it('NFR4: a doctor cannot approve, not even their own article', async () => {
    const article = await createArticle('doctor', 'in_review')

    await expect(
      reviewArticle(actors.doctor, article.id, { decision: 'approved' }),
    ).rejects.toMatchObject({ statusCode: 403 })
  })

  it('FR3: an admin can approve too and the review is recorded under the admin', async () => {
    const article = await createArticle('doctor', 'in_review')

    const { article: updated, review } = await reviewArticle(actors.admin, article.id, {
      decision: 'approved',
    })

    expect(updated.status).toBe('published')
    expect(review.reviewerId).toBe(actors.admin.id)
  })

  it.each([
    ['draft', 'approved'],
    ['rejected', 'approved'],
    ['published', 'approved'],
    ['draft', 'rejected'],
    ['rejected', 'rejected'],
    ['published', 'rejected'],
  ] as const)(
    'NFR4: an article in %s cannot be %s without going through review',
    async (status, decision) => {
      const article = await createArticle('doctor', status)
      const input =
        decision === 'approved' ? { decision } : { decision, comment: 'Brakuje źródeł.' }

      await expect(reviewArticle(actors.reviewer, article.id, input)).rejects.toMatchObject({
        statusCode: 409,
      })
      expect(await reviewsOf(article.id)).toEqual([])
    },
  )

  it('NFR4: two simultaneous decisions on one article produce exactly one review', async () => {
    const article = await createArticle('doctor', 'in_review')

    const results = await Promise.allSettled([
      reviewArticle(actors.reviewer, article.id, { decision: 'approved' }),
      reviewArticle(actors.reviewer, article.id, { decision: 'rejected', comment: 'Za krótki.' }),
    ])

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(results.find((result) => result.status === 'rejected')).toMatchObject({
      reason: { statusCode: 409 },
    })
    expect(await reviewsOf(article.id)).toHaveLength(1)
  })
})

describe('review history', () => {
  it('FR4: reject, resubmit and approve keeps every decision in order', async () => {
    const article = await createArticle('doctor')

    await submitForReview(actors.doctor, article.id)
    await reviewArticle(actors.reviewer, article.id, {
      decision: 'rejected',
      comment: 'Dodaj akapit o objawach.',
    })
    await submitForReview(actors.doctor, article.id)
    const { article: published } = await reviewArticle(actors.reviewer, article.id, {
      decision: 'approved',
    })

    expect(published.status).toBe('published')
    expect(
      (await reviewsOf(article.id)).map(({ decision, comment }) => ({ decision, comment })),
    ).toEqual([
      { decision: 'rejected', comment: 'Dodaj akapit o objawach.' },
      { decision: 'approved', comment: null },
    ])
  })
})
