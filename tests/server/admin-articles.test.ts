import { fileURLToPath } from 'node:url'
import { setup } from '@nuxt/test-utils/e2e'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import type { ArticleStatus } from '../../shared/utils/article-workflow'
import { articleBody, connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

const cookies = {} as Record<DemoAccount, string>
let categoryIds: string[]
let tagIds: string[]
const created: string[] = []

beforeAll(async () => {
  for (const account of ['doctor', 'otherDoctor', 'reviewer', 'admin'] as const) {
    cookies[account] = await login(demoAccounts[account].email)
  }
  categoryIds = (
    await db.query.articleCategories.findMany({ columns: { id: true }, limit: 2 })
  ).map(({ id }) => id)
  tagIds = (await db.query.articleTags.findMany({ columns: { id: true }, limit: 2 })).map(
    ({ id }) => id,
  )
})

afterAll(async () => {
  if (created.length) {
    await db.delete(schema.reviews).where(inArray(schema.reviews.articleId, created))
    await db.delete(schema.articles).where(inArray(schema.articles.id, created))
  }
  await close()
})

function api(account: DemoAccount | null, method: string, path: string, body?: unknown) {
  return request(account && cookies[account], method, `/api/panel/admin/articles${path}`, body)
}

function uniqueTitle(title: string) {
  return `${title} ${crypto.randomUUID().slice(0, 8)}`
}

function input(title: string) {
  return articleBody(title, categoryIds[1]!, [tagIds[1]!])
}

async function articleIn(
  status: ArticleStatus,
  account: DemoAccount = 'doctor',
): Promise<{ id: string; title: string; slug: string; doctorId: string }> {
  const response = await request(
    cookies[account],
    'POST',
    '/api/panel/articles',
    articleBody(uniqueTitle('Szczepienia dorosłych'), categoryIds[0]!, [tagIds[0]!]),
  )
  expect(response.status).toBe(201)
  const article = await response.json()
  created.push(article.id)
  await db
    .update(schema.articles)
    .set({ status, publishedAt: status === 'published' ? new Date('2026-01-15') : null })
    .where(eq(schema.articles.id, article.id))
  return article
}

async function stored(id: string) {
  return (await db.query.articles.findFirst({ where: eq(schema.articles.id, id) }))!
}

describe('listing and reading', () => {
  it('the admin list has articles of every doctor in every status, with the author', async () => {
    const draft = await articleIn('draft')
    const published = await articleIn('published', 'otherDoctor')

    const response = await api('admin', 'GET', '')

    expect(response.status).toBe(200)
    const list: { id: string; status: string; doctor: { id: string } }[] = await response.json()
    expect(list.find(({ id }) => id === draft.id)).toMatchObject({
      status: 'draft',
      doctor: { id: draft.doctorId },
    })
    expect(list.find(({ id }) => id === published.id)).toMatchObject({
      status: 'published',
      doctor: { id: published.doctorId },
    })
  })

  it("the admin reads another doctor's article with its review history", async () => {
    const article = await articleIn('rejected')
    const reviewer = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.reviewer.email),
    })
    await db.insert(schema.reviews).values({
      articleId: article.id,
      reviewerId: reviewer!.id,
      decision: 'rejected',
      comment: 'Brakuje schematu szczepień.',
    })

    const response = await api('admin', 'GET', `/${article.id}`)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: article.id,
      status: 'rejected',
      reviews: [{ decision: 'rejected', comment: 'Brakuje schematu szczepień.' }],
    })
  })

  it.each([crypto.randomUUID(), 'not-a-uuid'])('an unknown id %s gives 404', async (id) => {
    expect((await api('admin', 'GET', `/${id}`)).status).toBe(404)
    expect((await api('admin', 'PUT', `/${id}`, input('Cokolwiek'))).status).toBe(404)
  })
})

describe('editing', () => {
  it.each(['draft', 'in_review', 'rejected'] as const)(
    'the admin edits an article in %s, the status stays and the slug follows the title',
    async (status) => {
      const article = await articleIn(status)
      const title = uniqueTitle('Szczepienia po pięćdziesiątce')

      const response = await api('admin', 'PUT', `/${article.id}`, input(title))

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        title,
        status,
        slug: `szczepienia-po-piecdziesiatce-${title.slice(-8)}`,
        doctorId: article.doctorId,
        category: { id: categoryIds[1] },
        tags: [{ id: tagIds[1] }],
      })
    },
  )

  it('an edited published article stays published under the same address', async () => {
    const article = await articleIn('published')
    const before = await stored(article.id)

    const response = await api('admin', 'PUT', `/${article.id}`, input('Poprawiony tytuł'))

    expect(response.status).toBe(200)
    const after = await stored(article.id)
    expect(after).toMatchObject({
      title: 'Poprawiony tytuł',
      status: 'published',
      slug: before.slug,
      publishedAt: before.publishedAt,
    })
  })

  it('the admin cannot change the status, author or slug through the body', async () => {
    const article = await articleIn('in_review')
    const other = await articleIn('draft', 'otherDoctor')

    const response = await api('admin', 'PUT', `/${article.id}`, {
      ...input('Tytuł z podmienionym statusem'),
      status: 'published',
      publishedAt: new Date().toISOString(),
      doctorId: other.doctorId,
      slug: 'podrobiony-slug',
    })

    expect(response.status).toBe(200)
    expect(await stored(article.id)).toMatchObject({
      status: 'in_review',
      publishedAt: null,
      doctorId: article.doctorId,
      slug: expect.stringMatching(/^tytul-z-podmienionym-statusem/),
    })
  })

  it('invalid input and unknown categories are refused', async () => {
    const article = await articleIn('draft')

    const invalid = await api('admin', 'PUT', `/${article.id}`, input(' a '))
    const unknownCategory = await api('admin', 'PUT', `/${article.id}`, {
      ...input('Poprawny tytuł'),
      categoryId: crypto.randomUUID(),
    })

    expect(invalid.status).toBe(422)
    expect(unknownCategory.status).toBe(422)
    expect((await stored(article.id)).title).toBe(article.title)
  })
})

describe('deleting', () => {
  it.each(['draft', 'in_review', 'rejected', 'published'] as const)(
    'the admin deletes an article in %s',
    async (status) => {
      const article = await articleIn(status)

      const response = await api('admin', 'DELETE', `/${article.id}`)

      expect(response.status).toBe(204)
      expect(await db.query.articles.findFirst({ where: eq(schema.articles.id, article.id) })).toBe(
        undefined,
      )
    },
  )

  it('deleting an article removes its review history and tag links, other history stays', async () => {
    const article = await articleIn('published')
    const other = await articleIn('rejected')
    const reviewer = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.reviewer.email),
    })
    await db.insert(schema.reviews).values([
      { articleId: article.id, reviewerId: reviewer!.id, decision: 'approved' },
      { articleId: other.id, reviewerId: reviewer!.id, decision: 'rejected', comment: 'Popraw.' },
    ])

    expect((await api('admin', 'DELETE', `/${article.id}`)).status).toBe(204)

    expect(await db.$count(schema.reviews, eq(schema.reviews.articleId, article.id))).toBe(0)
    expect(
      await db.$count(schema.articleTagLinks, eq(schema.articleTagLinks.articleId, article.id)),
    ).toBe(0)
    expect(await db.$count(schema.reviews, eq(schema.reviews.articleId, other.id))).toBe(1)
  })

  it('a deleted published article is gone from the public site', async () => {
    const article = await articleIn('published')

    await api('admin', 'DELETE', `/${article.id}`)

    expect((await request(null, 'GET', `/api/articles/${article.slug}`)).status).toBe(404)
  })

  it.each([crypto.randomUUID(), 'not-a-uuid'])(
    'deleting an unknown id %s gives 404',
    async (id) => {
      expect((await api('admin', 'DELETE', `/${id}`)).status).toBe(404)
    },
  )
})

describe('access', () => {
  it.each(['doctor', 'reviewer'] as const)(
    '%s cannot use the admin article endpoints',
    async (account) => {
      const article = await articleIn('published', 'doctor')

      expect((await api(account, 'GET', '')).status).toBe(403)
      expect((await api(account, 'GET', `/${article.id}`)).status).toBe(403)
      expect((await api(account, 'PUT', `/${article.id}`, input('Przejęty tytuł'))).status).toBe(
        403,
      )
      expect((await api(account, 'DELETE', `/${article.id}`)).status).toBe(403)
      expect((await stored(article.id)).title).toBe(article.title)
    },
  )

  it('without a session the admin article endpoints answer 401', async () => {
    const article = await articleIn('draft')

    expect((await api(null, 'GET', '')).status).toBe(401)
    expect((await api(null, 'GET', `/${article.id}`)).status).toBe(401)
    expect((await api(null, 'PUT', `/${article.id}`, input('Bez sesji'))).status).toBe(401)
    expect((await api(null, 'DELETE', `/${article.id}`)).status).toBe(401)
    expect(await stored(article.id)).toBeDefined()
  })
})
