import { fileURLToPath } from 'node:url'
import { setup } from '@nuxt/test-utils/e2e'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import { articleBody, connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

const cookies = {} as Record<DemoAccount, string>
let categoryId: string
const created: string[] = []

beforeAll(async () => {
  for (const account of ['doctor', 'reviewer', 'admin'] as const) {
    cookies[account] = await login(demoAccounts[account].email)
  }
  categoryId = (await db.query.articleCategories.findFirst({ columns: { id: true } }))!.id
})

afterAll(async () => {
  if (created.length) {
    await db.delete(schema.reviews).where(inArray(schema.reviews.articleId, created))
    await db.delete(schema.articles).where(inArray(schema.articles.id, created))
  }
  await close()
})

function api(account: DemoAccount | null, method: string, path: string, body?: unknown) {
  return request(account && cookies[account], method, `/api/panel${path}`, body)
}

async function createDraft(title = 'Szczepienia przed podróżą') {
  const response = await api('doctor', 'POST', '/articles', articleBody(title, categoryId))
  const article = await response.json()
  created.push(article.id)
  return article as { id: string; title: string }
}

async function submittedArticle() {
  const article = await createDraft()
  expect((await api('doctor', 'POST', `/articles/${article.id}/submit`)).status).toBe(200)
  return article
}

function decide(account: DemoAccount | null, id: string, body: unknown) {
  return api(account, 'POST', `/reviews/${id}/decision`, body)
}

async function storedStatus(id: string) {
  const article = await db.query.articles.findFirst({ where: eq(schema.articles.id, id) })
  return article!.status
}

describe('review queue', () => {
  it('the queue lists submitted articles with their author, drafts stay out', async () => {
    const submitted = await submittedArticle()
    const draft = await createDraft()

    const response = await api('reviewer', 'GET', '/reviews')

    expect(response.status).toBe(200)
    const queue: { id: string; doctor: { lastName: string } }[] = await response.json()
    expect(queue.find(({ id }) => id === submitted.id)).toMatchObject({
      title: submitted.title,
      doctor: { lastName: expect.any(String) },
      category: { id: categoryId },
    })
    expect(queue.map(({ id }) => id)).not.toContain(draft.id)
  })

  it('the queue marks an article the doctor sent back after a rejection', async () => {
    const first = await submittedArticle()
    const fresh = await submittedArticle()
    await decide('reviewer', first.id, { decision: 'rejected', comment: 'Popraw wstęp' })
    expect((await api('doctor', 'POST', `/articles/${first.id}/submit`)).status).toBe(200)

    const queue: { id: string; resubmitted: boolean }[] = await (
      await api('reviewer', 'GET', '/reviews')
    ).json()

    expect(queue.find(({ id }) => id === first.id)?.resubmitted).toBe(true)
    expect(queue.find(({ id }) => id === fresh.id)?.resubmitted).toBe(false)
  })

  it('the oldest submission is at the top', async () => {
    const queue: { updatedAt: string }[] = await (await api('reviewer', 'GET', '/reviews')).json()
    const times = queue.map(({ updatedAt }) => Date.parse(updatedAt))

    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('a reviewer opens a submitted article with its content and history', async () => {
    const article = await submittedArticle()

    const response = await api('reviewer', 'GET', `/reviews/${article.id}`)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      id: article.id,
      status: 'in_review',
      content: { type: 'doc' },
      doctor: { lastName: expect.any(String) },
      reviews: [],
    })
  })

  it("a reviewer cannot open a doctor's draft", async () => {
    const draft = await createDraft()

    expect((await api('reviewer', 'GET', `/reviews/${draft.id}`)).status).toBe(404)
  })

  it.each([
    ['rejected', { decision: 'rejected', comment: 'Za krótki.' }],
    ['published', { decision: 'approved' }],
  ] as const)('an article leaves the review view once it is %s', async (_, decision) => {
    const article = await submittedArticle()
    await decide('reviewer', article.id, decision)

    expect((await api('reviewer', 'GET', `/reviews/${article.id}`)).status).toBe(404)
  })
})

describe('review history', () => {
  type HistoryEntry = {
    decision: string
    comment: string | null
    article: { id: string; status: string; doctor: { lastName: string } }
  }

  async function history(account: DemoAccount) {
    const response = await api(account, 'GET', '/review-history')
    expect(response.status).toBe(200)
    return (await response.json()) as HistoryEntry[]
  }

  it("the history lists the reviewer's decisions, newest first", async () => {
    const rejected = await submittedArticle()
    const approved = await submittedArticle()
    await decide('reviewer', rejected.id, { decision: 'rejected', comment: 'Brak źródeł' })
    await decide('reviewer', approved.id, { decision: 'approved' })

    const entries = await history('reviewer')
    const ids = entries.map(({ article }) => article.id)

    expect(ids.indexOf(approved.id)).toBeLessThan(ids.indexOf(rejected.id))
    expect(entries.find(({ article }) => article.id === rejected.id)).toMatchObject({
      decision: 'rejected',
      comment: 'Brak źródeł',
      article: { status: 'rejected', doctor: { lastName: expect.any(String) } },
    })
    expect(entries.find(({ article }) => article.id === approved.id)).toMatchObject({
      decision: 'approved',
      article: { status: 'published' },
    })
  })

  it("the history leaves out other reviewers' decisions", async () => {
    const article = await submittedArticle()
    await decide('admin', article.id, { decision: 'approved' })

    const ids = (await history('reviewer')).map(({ article }) => article.id)

    expect(ids).not.toContain(article.id)
  })

  it('a doctor cannot read the review history', async () => {
    expect((await api('doctor', 'GET', '/review-history')).status).toBe(403)
  })
})

describe('review decisions', () => {
  it('a reviewer approves and the article is published', async () => {
    const article = await submittedArticle()

    const response = await decide('reviewer', article.id, { decision: 'approved' })

    expect(response.status).toBe(200)
    const { article: updated, review } = await response.json()
    expect(updated).toMatchObject({ status: 'published', publishedAt: expect.any(String) })
    expect(review).toMatchObject({ decision: 'approved', comment: null })
  })

  it('a reviewer rejects with a comment and the doctor sees it', async () => {
    const article = await submittedArticle()

    const response = await decide('reviewer', article.id, {
      decision: 'rejected',
      comment: 'Podaj źródła zaleceń.',
    })

    expect(response.status).toBe(200)
    const own = await (await api('doctor', 'GET', `/articles/${article.id}`)).json()
    expect(own).toMatchObject({
      status: 'rejected',
      reviews: [{ decision: 'rejected', comment: 'Podaj źródła zaleceń.' }],
    })
  })

  it('a rejection without a comment is refused with the field issue', async () => {
    const article = await submittedArticle()

    const response = await decide('reviewer', article.id, { decision: 'rejected', comment: ' ' })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues[0].path).toEqual(['comment'])
    expect(await storedStatus(article.id)).toBe('in_review')
  })

  it('a draft cannot be approved', async () => {
    const draft = await createDraft()

    expect((await decide('reviewer', draft.id, { decision: 'approved' })).status).toBe(409)
    expect(await storedStatus(draft.id)).toBe('draft')
  })

  it('a published article cannot be pulled back by a rejection', async () => {
    const article = await submittedArticle()
    await decide('reviewer', article.id, { decision: 'approved' })

    const response = await decide('reviewer', article.id, {
      decision: 'rejected',
      comment: 'Jednak nie.',
    })

    expect(response.status).toBe(409)
    expect(await storedStatus(article.id)).toBe('published')
    expect(await db.$count(schema.reviews, eq(schema.reviews.articleId, article.id))).toBe(1)
  })

  it.each([{ decision: 'published' }, {}])('an unknown decision %o is refused', async (body) => {
    const article = await submittedArticle()

    expect((await decide('reviewer', article.id, body)).status).toBe(422)
    expect(await storedStatus(article.id)).toBe('in_review')
  })

  it('an admin can review too', async () => {
    const article = await submittedArticle()

    expect((await api('admin', 'GET', '/reviews')).status).toBe(200)
    expect((await decide('admin', article.id, { decision: 'approved' })).status).toBe(200)
    expect(await storedStatus(article.id)).toBe('published')
  })
})

describe('access', () => {
  it('a doctor cannot see the queue or decide, not even on their own article', async () => {
    const article = await submittedArticle()

    const statuses = await Promise.all([
      api('doctor', 'GET', '/reviews'),
      api('doctor', 'GET', `/reviews/${article.id}`),
      decide('doctor', article.id, { decision: 'approved' }),
    ]).then((responses) => responses.map((response) => response.status))

    expect(statuses).toEqual([403, 403, 403])
    expect(await storedStatus(article.id)).toBe('in_review')
  })

  it('without a session the endpoints answer 401', async () => {
    const article = await submittedArticle()

    expect((await api(null, 'GET', '/reviews')).status).toBe(401)
    expect((await api(null, 'GET', `/reviews/${article.id}`)).status).toBe(401)
    expect((await decide(null, article.id, { decision: 'approved' })).status).toBe(401)
  })
})

describe('full workflow', () => {
  it('draft, rejection, revision, resubmission and publication', async () => {
    const article = await createDraft('Kiedy zgłosić się z gorączką')
    const resubmit = () => api('doctor', 'POST', `/articles/${article.id}/submit`)

    expect((await resubmit()).status).toBe(200)
    await decide('reviewer', article.id, {
      decision: 'rejected',
      comment: 'Dodaj objawy alarmowe u dzieci.',
    })
    const revised = await api(
      'doctor',
      'PUT',
      `/articles/${article.id}`,
      articleBody('Kiedy zgłosić się z gorączką u dziecka', categoryId),
    )
    expect(revised.status).toBe(200)
    expect((await resubmit()).status).toBe(200)
    expect((await decide('reviewer', article.id, { decision: 'approved' })).status).toBe(200)

    const final = await (await api('doctor', 'GET', `/articles/${article.id}`)).json()
    expect(final).toMatchObject({
      title: 'Kiedy zgłosić się z gorączką u dziecka',
      status: 'published',
      reviews: [
        { decision: 'rejected', comment: 'Dodaj objawy alarmowe u dzieci.' },
        { decision: 'approved', comment: null },
      ],
    })
    expect((await resubmit()).status).toBe(409)
    expect(
      (await api('doctor', 'PUT', `/articles/${article.id}`, articleBody('Po fakcie', categoryId)))
        .status,
    ).toBe(409)
  })
})
