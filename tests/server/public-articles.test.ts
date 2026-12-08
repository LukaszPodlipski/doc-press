import { fileURLToPath } from 'node:url'
import { setup } from '@nuxt/test-utils/e2e'
import { and, eq, inArray, ne } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { articleBody, connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

const cookies = {} as Record<DemoAccount, string>
let categoryId: string
const createdArticles: string[] = []
const createdUsers: string[] = []

beforeAll(async () => {
  for (const account of ['doctor', 'reviewer', 'admin'] as const) {
    cookies[account] = await login(demoAccounts[account].email)
  }
  categoryId = (await db.query.articleCategories.findFirst({ columns: { id: true } }))!.id
})

afterAll(async () => {
  if (createdArticles.length) {
    await db.delete(schema.reviews).where(inArray(schema.reviews.articleId, createdArticles))
    await db.delete(schema.articles).where(inArray(schema.articles.id, createdArticles))
  }
  if (createdUsers.length) {
    await db
      .delete(schema.doctorProfiles)
      .where(inArray(schema.doctorProfiles.userId, createdUsers))
    await db.delete(schema.users).where(inArray(schema.users.id, createdUsers))
  }
  await close()
})

type Teaser = {
  slug: string
  title: string
  excerpt: string
  publishedAt: string
  category: { name: string; slug: string }
  doctor: { id: string; name: string; title: string | null; pwz: string; specializations: string[] }
}
type ArticleList = { items: Teaser[]; total: number; page: number; pageSize: number }
type Article = Teaser & { html: string }

function get(path: string) {
  return request(null, 'GET', path)
}

async function json<T>(path: string): Promise<T> {
  const response = await get(path)
  expect(response.status, path).toBe(200)
  return response.json()
}

async function writeArticle(cookie: string, title: string, text = 'Usiądź i odpocznij.') {
  const body = articleBody(title, categoryId)
  body.content.content[0]!.content![0]!.text = text
  const response = await request(cookie, 'POST', '/api/panel/articles', body)
  expect(response.status).toBe(201)
  const article = (await response.json()) as { id: string; slug: string }
  createdArticles.push(article.id)
  return article
}

async function publish(cookie: string, title: string, text?: string) {
  const article = await writeArticle(cookie, title, text)
  await request(cookie, 'POST', `/api/panel/articles/${article.id}/submit`)
  const decision = await request(
    cookies.reviewer,
    'POST',
    `/api/panel/reviews/${article.id}/decision`,
    { decision: 'approved' },
  )
  expect(decision.status).toBe(200)
  return article
}

describe('published articles', () => {
  it('the list shows only published articles, newest first', async () => {
    const { items, total } = await json<ArticleList>('/api/articles?limit=48')

    const stored = await db.query.articles.findMany({
      columns: { slug: true, status: true, publishedAt: true },
      where: inArray(
        schema.articles.slug,
        items.map(({ slug }) => slug),
      ),
    })
    expect(stored).toHaveLength(items.length)
    expect(stored.every(({ status }) => status === 'published')).toBe(true)
    expect(total).toBeGreaterThanOrEqual(items.length)
    const dates = items.map(({ publishedAt }) => publishedAt)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('drafts, articles in review and rejected articles are not public', async () => {
    const hidden = await db.query.articles.findMany({
      columns: { slug: true },
      where: ne(schema.articles.status, 'published'),
    })
    expect(hidden.length).toBeGreaterThan(0)

    const { items } = await json<ArticleList>('/api/articles?limit=48')
    const listed = new Set(items.map(({ slug }) => slug))
    for (const { slug } of hidden) {
      expect(listed.has(slug)).toBe(false)
      expect((await get(`/api/articles/${encodeURIComponent(slug)}`)).status).toBe(404)
    }
  })

  it('a published article comes with its HTML body and the author stamp data', async () => {
    const article = await publish(cookies.doctor, 'Jak mierzyć tętno w domu', 'Policz uderzenia.')

    const published = await json<Article>(`/api/articles/${article.slug}`)

    expect(published.title).toBe('Jak mierzyć tętno w domu')
    expect(published.html).toBe('<p>Policz uderzenia.</p>')
    expect(published.excerpt).toBe('Policz uderzenia.')
    expect(published.doctor).toMatchObject({
      name: 'Anna Nowicka',
      title: 'dr n. med.',
      specializations: ['kardiologia'],
    })
    expect(published.doctor.pwz).toMatch(/^\d{7}$/)
  })

  it('the public API does not expose panel data', async () => {
    const article = await publish(cookies.doctor, 'Woda w upały')

    const published = await json<Article>(`/api/articles/${article.slug}`)
    const { items } = await json<ArticleList>('/api/articles?limit=1')

    for (const record of [published, items[0]!]) {
      expect(record).not.toHaveProperty('id')
      expect(record).not.toHaveProperty('status')
      expect(record).not.toHaveProperty('content')
      expect(record.doctor).not.toHaveProperty('userId')
      expect(JSON.stringify(record)).not.toContain('@demo.local')
    }
  })

  it('text from the editor is escaped in the rendered HTML', async () => {
    const article = await publish(
      cookies.doctor,
      'Skrypty w treści',
      '<script>alert(1)</script> <img src=x onerror=alert(1)>',
    )

    const { html } = await json<Article>(`/api/articles/${article.slug}`)

    expect(html).not.toContain('<script>')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('articles of a deactivated doctor stay public', async () => {
    const created = await request(cookies.admin, 'POST', '/api/panel/admin/users', {
      role: 'doctor',
      firstName: 'Olga',
      lastName: 'Wycofana',
      email: `olga.${crypto.randomUUID().slice(0, 8)}@demo.local`,
      password: 'Bezpieczne1!',
      pwzNumber: randomPwz(),
      specializationIds: [
        (await db.query.doctorSpecializations.findFirst({ columns: { id: true } }))!.id,
      ],
    })
    expect(created.status).toBe(201)
    const doctor = (await created.json()) as { id: string; email: string }
    createdUsers.push(doctor.id)
    const article = await publish(await login(doctor.email, 'Bezpieczne1!'), 'Ostatni tekst')

    const deactivated = await request(
      cookies.admin,
      'PATCH',
      `/api/panel/admin/users/${doctor.id}`,
      {
        isActive: false,
      },
    )
    expect(deactivated.status).toBe(200)

    expect((await get(`/api/articles/${article.slug}`)).status).toBe(200)
    const doctors = await json<{ name: string }[]>('/api/doctors')
    expect(doctors.map(({ name }) => name)).toContain('Olga Wycofana')
  })

  it('an unknown slug gives 404', async () => {
    expect((await get('/api/articles/nie-ma-takiego-artykulu')).status).toBe(404)
  })
})

describe('filters and pages', () => {
  it('the list can be narrowed to one category', async () => {
    const category = await db.query.articleCategories.findFirst({
      columns: { id: true, name: true, slug: true },
      where: eq(schema.articleCategories.slug, 'hormony'),
    })

    const { items, total } = await json<ArticleList>(
      `/api/articles?category=${category!.slug}&limit=48`,
    )

    expect(items.length).toBeGreaterThan(0)
    expect(items.every(({ category: c }) => c.slug === 'hormony')).toBe(true)
    expect(total).toBe(
      await db.$count(
        schema.articles,
        and(eq(schema.articles.status, 'published'), eq(schema.articles.categoryId, category!.id)),
      ),
    )
  })

  it('the list can be narrowed to one doctor', async () => {
    const {
      items: [first],
    } = await json<ArticleList>('/api/articles?limit=1')

    const { items } = await json<ArticleList>(`/api/articles?doctor=${first!.doctor.id}&limit=48`)

    expect(items.length).toBeGreaterThan(0)
    expect(items.every(({ doctor }) => doctor.id === first!.doctor.id)).toBe(true)
  })

  it('an unknown category gives an empty list', async () => {
    expect(await json<ArticleList>('/api/articles?category=nie-ma-takiej')).toMatchObject({
      items: [],
      total: 0,
    })
  })

  it('pages do not overlap and bad parameters fall back to defaults', async () => {
    const doctor = await quietDoctorWith(4)
    const query = `/api/articles?doctor=${doctor}&limit=3`

    const first = await json<ArticleList>(query)
    const second = await json<ArticleList>(`${query}&page=2`)
    const fallback = await json<ArticleList>(`/api/articles?page=abc&limit=-5&doctor=${doctor}`)

    expect(first.items).toHaveLength(3)
    const firstSlugs = first.items.map(({ slug }) => slug)
    expect(second.items.length).toBeGreaterThan(0)
    for (const { slug } of second.items) expect(firstSlugs).not.toContain(slug)
    expect(fallback).toMatchObject({ page: 1, pageSize: 12, total: first.total })
  })
})

describe('sections and doctors', () => {
  it('sections list only categories with published articles and count them', async () => {
    const categories = await json<{ slug: string; articleCount: number }[]>('/api/categories')
    const withArticles = await db
      .selectDistinct({ slug: schema.articleCategories.slug })
      .from(schema.articleCategories)
      .innerJoin(
        schema.articles,
        and(
          eq(schema.articles.categoryId, schema.articleCategories.id),
          eq(schema.articles.status, 'published'),
        ),
      )

    expect(categories.map(({ slug }) => slug).sort()).toEqual(
      withArticles.map(({ slug }) => slug).sort(),
    )
    const written = await db.query.articleCategories.findFirst({ columns: { slug: true } })
    const quiet = categories.find(({ slug }) => slug !== written!.slug)!
    const { total } = await json<ArticleList>(`/api/articles?category=${quiet.slug}`)
    expect(quiet.articleCount).toBe(total)
  })

  it('every doctor is listed with the number of published articles', async () => {
    const doctors = await json<{ name: string; articleCount: number }[]>('/api/doctors')

    expect(doctors.find(({ name }) => name === 'Małgorzata Szczepańska-Wróblewska')).toMatchObject({
      articleCount: 0,
    })
    expect(doctors.find(({ name }) => name === 'Anna Nowicka')!.articleCount).toBeGreaterThan(0)
  })
})

describe('doctor profile', () => {
  type Profile = {
    id: string
    name: string
    pwz: string
    bio: string | null
    specializations: string[]
    articleCount: number
  }

  it('the profile shows the bio, the stamp data and the published article count', async () => {
    const id = await quietDoctorWith(1)

    const profile = await json<Profile>(`/api/doctors/${id}`)

    expect(profile.bio).toBeTruthy()
    expect(profile.pwz).toMatch(/^\d{7}$/)
    expect(profile.specializations.length).toBeGreaterThan(0)
    const { total } = await json<ArticleList>(`/api/articles?doctor=${id}&limit=1`)
    expect(profile.articleCount).toBe(total)
    expect(Object.keys(profile)).not.toEqual(
      expect.arrayContaining([expect.stringMatching(/email|userId|isActive|passwordHash/)]),
    )
  })

  it('a doctor without articles still has a public profile', async () => {
    const doctors = await json<{ id: string; name: string }[]>('/api/doctors')
    const { id } = doctors.find(({ name }) => name === 'Małgorzata Szczepańska-Wróblewska')!

    const profile = await json<Profile>(`/api/doctors/${id}`)

    expect(profile).toMatchObject({ name: 'Małgorzata Szczepańska-Wróblewska', articleCount: 0 })
  })

  it.each([crypto.randomUUID(), 'not-a-uuid'])('an unknown doctor %s gives 404', async (id) => {
    expect((await get(`/api/doctors/${id}`)).status).toBe(404)
  })
})

describe('search', () => {
  const token = () => Math.random().toString(36).slice(2, 10).replace(/\d/g, 'k')
  const search = (query: string) =>
    json<ArticleList>(`/api/articles?q=${encodeURIComponent(query)}`)

  it('search ignores letter case and Polish diacritics', async () => {
    const word = token()
    const article = await publish(cookies.doctor, `Żółtaczka u dorosłych ${word}`)

    for (const query of [`żółtaczka ${word}`, `ZOLTACZKA ${word.toUpperCase()}`]) {
      const { items } = await search(query)
      expect(
        items.map(({ slug }) => slug),
        query,
      ).toEqual([article.slug])
    }
  })

  it('search looks into the article text and needs every word to match', async () => {
    const [inTitle, inText] = [token(), token()]
    const article = await publish(cookies.doctor, `Ból głowy ${inTitle}`, `Odpocznij ${inText}.`)

    expect((await search(`${inTitle} ${inText}`)).items.map(({ slug }) => slug)).toEqual([
      article.slug,
    ])
    expect((await search(`${inTitle} ${token()}`)).total).toBe(0)
  })

  it('percent signs and underscores in the query are not wildcards', async () => {
    const word = token()
    await publish(cookies.doctor, `Witamina D ${word}`)

    expect((await search(`${word.slice(0, -1)}_`)).total).toBe(0)
    expect((await search(`${word.slice(0, 3)}%${word.slice(-3)}`)).total).toBe(0)
    expect((await search(word)).total).toBe(1)
  })

  it('search does not match the structure of the editor content', async () => {
    const word = token()
    await publish(cookies.doctor, `Sen a odporność ${word}`)

    expect((await search(`paragraph ${word}`)).total).toBe(0)
    expect((await search(`type ${word}`)).total).toBe(0)
  })

  it('drafts are not found by search', async () => {
    const word = token()
    await writeArticle(cookies.doctor, `Szkic o alergii ${word}`)

    expect((await search(word)).total).toBe(0)
  })
})

describe('search engines', () => {
  it('robots.txt keeps crawlers out of the panel and points to the sitemap', async () => {
    const response = await get('/robots.txt')
    const text = await response.text()

    expect(response.status).toBe(200)
    expect(text).toContain('Disallow: /panel')
    expect(text).toMatch(/^Sitemap: https?:\/\/\S+\/sitemap\.xml$/m)
  })

  it('the sitemap lists published articles and doctors, drafts stay out', async () => {
    const published = await publish(
      cookies.doctor,
      `Artykuł do mapy strony ${crypto.randomUUID().slice(0, 8)}`,
    )
    const draft = await writeArticle(
      cookies.doctor,
      `Szkic poza mapą strony ${crypto.randomUUID().slice(0, 8)}`,
    )
    const [doctor] = await json<{ id: string }[]>('/api/doctors')

    const response = await get('/sitemap.xml')
    const xml = await response.text()

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('application/xml')
    expect(xml).toContain(`/articles/${published.slug}</loc>`)
    expect(xml).toContain(`/doctors/${doctor!.id}</loc>`)
    expect(xml).not.toContain(`/articles/${draft.slug}</loc>`)
  })

  it('responses carry security headers', async () => {
    const response = await get('/api/health')

    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'")
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('x-frame-options')).toBe('DENY')
    expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
  })
})

// other test files publish as the demo doctors, so counts for anyone else stay put
async function quietDoctorWith(minimum: number) {
  const demoNames = Object.values(demoAccounts).map(
    (account) => `${account.firstName} ${account.lastName}`,
  )
  for (const doctor of await json<{ id: string; name: string }[]>('/api/doctors')) {
    if (demoNames.includes(doctor.name)) continue
    const { total } = await json<ArticleList>(`/api/articles?doctor=${doctor.id}&limit=1`)
    if (total >= minimum) return doctor.id
  }
  throw new Error(`no doctor outside the demo accounts has ${minimum} articles`)
}

function randomPwz() {
  for (;;) {
    const digits = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
    const check = pwzCheckDigit(digits)
    if (check !== 0 && check !== 10) return `${check}${digits}`
  }
}
