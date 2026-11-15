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
  tagIds = (await db.query.articleTags.findMany({ columns: { id: true }, limit: 3 })).map(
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
  return request(account && cookies[account], method, `/api/panel/articles${path}`, body)
}

function draftInput(title = 'Jak mierzyć ciśnienie w domu') {
  return articleBody(title, categoryIds[0]!, [tagIds[0]!, tagIds[1]!])
}

async function createDraft(account: DemoAccount = 'doctor', input = draftInput()) {
  const response = await api(account, 'POST', '', input)
  expect(response.status).toBe(201)
  const article = await response.json()
  created.push(article.id)
  return article
}

function byIdStatuses(account: DemoAccount | null, id: string) {
  return Promise.all([
    api(account, 'GET', `/${id}`),
    api(account, 'PUT', `/${id}`, draftInput()),
    api(account, 'DELETE', `/${id}`),
    api(account, 'POST', `/${id}/submit`),
  ]).then((responses) => responses.map((response) => response.status))
}

async function storedStatus(id: string) {
  const article = await db.query.articles.findFirst({ where: eq(schema.articles.id, id) })
  return article!.status
}

async function setStatus(id: string, status: ArticleStatus) {
  await db.update(schema.articles).set({ status }).where(eq(schema.articles.id, id))
}

describe('creating drafts', () => {
  it('FR1, FR6: a doctor creates a draft with a category and tags', async () => {
    const article = await createDraft()

    expect(article).toMatchObject({
      title: 'Jak mierzyć ciśnienie w domu',
      slug: expect.stringMatching(/^jak-mierzyc-cisnienie-w-domu(-\d+)?$/),
      status: 'draft',
      publishedAt: null,
      category: { id: categoryIds[0] },
      reviews: [],
    })
    expect(article.tags.map((tag: { id: string }) => tag.id).sort()).toEqual(
      [tagIds[0], tagIds[1]].sort(),
    )
  })

  it('FR1: two drafts with the same title get different slugs', async () => {
    const suffix = crypto.randomUUID().slice(0, 8)
    const title = `Ból głowy ${suffix}`
    const first = await createDraft('doctor', draftInput(title))
    const second = await createDraft('otherDoctor', draftInput(title))

    expect(second.slug).not.toBe(first.slug)
    expect(first.slug).toBe(`bol-glowy-${suffix}`)
    expect(second.slug).toBe(`bol-glowy-${suffix}-2`)
  })

  it('FR1: invalid input is refused with the field issues', async () => {
    const response = await api('doctor', 'POST', '', { ...draftInput(' a '), categoryId: 'x' })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0]).sort()).toEqual([
      'categoryId',
      'title',
    ])
  })

  it.each([
    ['a node the editor cannot produce', { type: 'image', attrs: { src: '/x.png' } }],
    [
      'a javascript link',
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: 'kliknij',
            marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
          },
        ],
      },
    ],
  ])('FR1, NFR2: content with %s is refused', async (_, node) => {
    const response = await api('doctor', 'POST', '', {
      ...draftInput(),
      content: { type: 'doc', content: [node] },
    })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0])).toEqual(['content'])
  })

  it('NFR4: status, author, slug and publication date cannot be set from the body', async () => {
    const otherUser = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.otherDoctor.email),
    })
    const otherProfile = await db.query.doctorProfiles.findFirst({
      columns: { id: true },
      where: eq(schema.doctorProfiles.userId, otherUser!.id),
    })
    const forged = {
      status: 'published',
      publishedAt: new Date().toISOString(),
      doctorId: otherProfile!.id,
      slug: 'podrobiony-slug',
    }

    const article = await createDraft('doctor', { ...draftInput(), ...forged })

    expect(article).toMatchObject({ status: 'draft', publishedAt: null })
    expect(article.doctorId).not.toBe(forged.doctorId)
    expect(article.slug).not.toBe(forged.slug)

    const response = await api('doctor', 'PUT', `/${article.id}`, {
      ...draftInput('Tytuł po edycji'),
      ...forged,
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      status: 'draft',
      publishedAt: null,
      doctorId: article.doctorId,
      slug: expect.stringMatching(/^tytul-po-edycji/),
    })
  })

  it.each([
    ['category', { categoryId: crypto.randomUUID() }],
    ['tag', { tagIds: [crypto.randomUUID()] }],
  ])('FR6: an unknown %s is refused', async (_, override) => {
    const response = await api('doctor', 'POST', '', { ...draftInput(), ...override })

    expect(response.status).toBe(422)
  })
})

describe('reading own articles', () => {
  it("FR1: the list contains the doctor's own articles only", async () => {
    const own = await createDraft()
    const foreign = await createDraft('otherDoctor')

    const ids = (await (await api('doctor', 'GET', '')).json()).map(
      (article: { id: string }) => article.id,
    )

    expect(ids).toContain(own.id)
    expect(ids).not.toContain(foreign.id)
  })

  it('FR4: a rejected article comes back with the reviewer comment', async () => {
    const article = await createDraft()
    await setStatus(article.id, 'rejected')
    const reviewer = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.reviewer.email),
    })
    await db.insert(schema.reviews).values({
      articleId: article.id,
      reviewerId: reviewer!.id,
      decision: 'rejected',
      comment: 'Dodaj normy dla osób starszych.',
    })

    const response = await api('doctor', 'GET', `/${article.id}`)

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      status: 'rejected',
      reviews: [{ decision: 'rejected', comment: 'Dodaj normy dla osób starszych.' }],
    })
    const list: { id: string }[] = await (await api('doctor', 'GET', '')).json()
    expect(list.find(({ id }) => id === article.id)).toMatchObject({
      lastReview: { decision: 'rejected', comment: 'Dodaj normy dla osób starszych.' },
    })
  })

  it.each([crypto.randomUUID(), 'not-a-uuid'])('FR1: an unknown id %s gives 404', async (id) => {
    expect((await api('doctor', 'GET', `/${id}`)).status).toBe(404)
  })
})

describe('editing drafts', () => {
  it('FR1, FR6: a doctor edits their draft and the slug follows the title', async () => {
    const article = await createDraft()
    const title = `Nadciśnienie u młodych ${crypto.randomUUID().slice(0, 8)}`

    const response = await api('doctor', 'PUT', `/${article.id}`, {
      ...draftInput(title),
      categoryId: categoryIds[1],
      tagIds: [tagIds[2]],
    })

    expect(response.status).toBe(200)
    const updated = await response.json()
    expect(updated).toMatchObject({
      title,
      slug: `nadcisnienie-u-mlodych-${title.slice(-8)}`,
      category: { id: categoryIds[1] },
      tags: [{ id: tagIds[2] }],
    })
  })

  it('FR4: a doctor revises a rejected article', async () => {
    const article = await createDraft()
    await setStatus(article.id, 'rejected')

    const response = await api('doctor', 'PUT', `/${article.id}`, draftInput('Poprawiony tytuł'))

    expect(response.status).toBe(200)
    expect((await response.json()).status).toBe('rejected')
  })

  it.each(['in_review', 'published'] as const)(
    'NFR4: an article in %s cannot be edited',
    async (status) => {
      const article = await createDraft()
      await setStatus(article.id, status)

      const response = await api('doctor', 'PUT', `/${article.id}`, draftInput('Zmiana po fakcie'))

      expect(response.status).toBe(409)
      const stored = await db.query.articles.findFirst({
        where: eq(schema.articles.id, article.id),
      })
      expect(stored!.title).toBe(article.title)
    },
  )
})

describe('deleting drafts', () => {
  it('FR1: a doctor deletes their draft', async () => {
    const article = await createDraft()

    expect((await api('doctor', 'DELETE', `/${article.id}`)).status).toBe(204)
    expect((await api('doctor', 'GET', `/${article.id}`)).status).toBe(404)
  })

  it.each(['rejected', 'in_review', 'published'] as const)(
    'FR1: an article in %s cannot be deleted',
    async (status) => {
      const article = await createDraft()
      await setStatus(article.id, status)

      expect((await api('doctor', 'DELETE', `/${article.id}`)).status).toBe(409)
    },
  )
})

describe('submitting for review', () => {
  it('FR2: a doctor submits their draft and can no longer edit it', async () => {
    const article = await createDraft()

    const response = await api('doctor', 'POST', `/${article.id}/submit`)

    expect(response.status).toBe(200)
    expect((await response.json()).status).toBe('in_review')
    expect((await api('doctor', 'PUT', `/${article.id}`, draftInput())).status).toBe(409)
  })
})

describe('access', () => {
  it("NFR3: a doctor cannot read, edit, delete or submit another doctor's article", async () => {
    const article = await createDraft('otherDoctor')

    expect(await byIdStatuses('doctor', article.id)).toEqual([403, 403, 403, 403])
    expect(await storedStatus(article.id)).toBe('draft')
  })

  it.each(['reviewer', 'admin'] as const)(
    'NFR3: %s cannot use the doctor endpoints',
    async (account) => {
      const article = await createDraft()

      expect((await api(account, 'GET', '')).status).toBe(403)
      expect((await api(account, 'POST', '', draftInput())).status).toBe(403)
      expect(await byIdStatuses(account, article.id)).toEqual([403, 403, 403, 403])
      expect(await storedStatus(article.id)).toBe('draft')
    },
  )

  it('NFR2: without a session the endpoints answer 401', async () => {
    const article = await createDraft()

    expect((await api(null, 'GET', '')).status).toBe(401)
    expect((await api(null, 'POST', '', draftInput())).status).toBe(401)
    expect(await byIdStatuses(null, article.id)).toEqual([401, 401, 401, 401])
    expect(await storedStatus(article.id)).toBe('draft')
  })
})
