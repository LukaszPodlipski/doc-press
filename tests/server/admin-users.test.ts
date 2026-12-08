import { fileURLToPath } from 'node:url'
import { setup } from '@nuxt/test-utils/e2e'
import { eq, inArray } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DEMO_PASSWORD, demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

const cookies = {} as Record<DemoAccount, string>
let specializationIds: string[]
const createdEmails: string[] = []
const createdArticles: string[] = []
const anonymized: string[] = []

beforeAll(async () => {
  for (const account of ['admin', 'doctor', 'reviewer'] as const) {
    cookies[account] = await login(demoAccounts[account].email)
  }
  specializationIds = (
    await db.query.doctorSpecializations.findMany({ columns: { id: true }, limit: 2 })
  ).map(({ id }) => id)
})

afterAll(async () => {
  if (createdArticles.length) {
    await db.delete(schema.reviews).where(inArray(schema.reviews.articleId, createdArticles))
    await db.delete(schema.articles).where(inArray(schema.articles.id, createdArticles))
  }
  if (anonymized.length) {
    await db.delete(schema.users).where(inArray(schema.users.id, anonymized))
  }
  if (createdEmails.length) {
    const created = await db.query.users.findMany({
      columns: { id: true },
      where: inArray(schema.users.email, createdEmails),
    })
    const ids = created.map(({ id }) => id)
    if (ids.length) {
      await db.delete(schema.doctorProfiles).where(inArray(schema.doctorProfiles.userId, ids))
      await db.delete(schema.users).where(inArray(schema.users.id, ids))
    }
  }
  await close()
})

function api(account: DemoAccount | null, method: string, path: string, body?: unknown) {
  return request(account && cookies[account], method, `/api/panel/admin${path}`, body)
}

function uniqueEmail(prefix: string) {
  const email = `${prefix}.${crypto.randomUUID().slice(0, 8)}@demo.local`
  createdEmails.push(email)
  return email
}

function randomPwz() {
  for (;;) {
    const digits = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
    const check = pwzCheckDigit(digits)
    if (check !== 0 && check !== 10) return `${check}${digits}`
  }
}

function reviewerInput() {
  return {
    role: 'reviewer',
    firstName: 'Ewa',
    lastName: 'Domańska',
    email: uniqueEmail('recenzent'),
    password: 'Bezpieczne1!',
  }
}

function doctorInput() {
  return {
    role: 'doctor',
    email: uniqueEmail('lekarz'),
    password: 'Bezpieczne1!',
    firstName: 'Zofia',
    lastName: 'Kalinowska',
    title: 'dr n. med.',
    pwzNumber: randomPwz(),
    bio: 'Kardiolog z dwudziestoletnim doświadczeniem.',
    specializationIds,
  }
}

async function create(input: Record<string, unknown>) {
  const response = await api('admin', 'POST', '/users', input)
  expect(response.status, await response.clone().text()).toBe(201)
  return response.json()
}

async function loginStatus(email: string, password = 'Bezpieczne1!') {
  const response = await request(null, 'POST', '/api/auth/login', { email, password })
  return response.status
}

describe('creating accounts', () => {
  it('the admin creates a reviewer account that can log in and review', async () => {
    const input = reviewerInput()

    const user = await create(input)

    expect(user).toMatchObject({
      firstName: 'Ewa',
      lastName: 'Domańska',
      email: input.email,
      role: 'reviewer',
      isActive: true,
      doctorProfile: null,
    })
    expect(user).not.toHaveProperty('passwordHash')
    const cookie = await login(input.email, input.password)
    expect((await request(cookie, 'GET', '/api/panel/reviews')).status).toBe(200)
  })

  it('the admin creates a doctor account with a profile and specializations', async () => {
    const input = doctorInput()

    const user = await create(input)

    expect(user).toMatchObject({
      firstName: 'Zofia',
      lastName: 'Kalinowska',
      email: input.email,
      role: 'doctor',
      isActive: true,
      avatarUrl: null,
      doctorProfile: {
        title: 'dr n. med.',
        pwzNumber: input.pwzNumber,
        bio: input.bio,
      },
    })
    expect(user.doctorProfile.specializations.map(({ id }: { id: string }) => id).sort()).toEqual(
      [...specializationIds].sort(),
    )
    const cookie = await login(input.email, input.password)
    expect((await request(cookie, 'GET', '/api/panel/articles')).status).toBe(200)
  })

  it('the new accounts appear in the admin list', async () => {
    const doctor = await create(doctorInput())

    const response = await api('admin', 'GET', '/users')

    expect(response.status).toBe(200)
    const list: { id: string; email: string }[] = await response.json()
    expect(list.find(({ id }) => id === doctor.id)).toMatchObject({
      email: doctor.email,
      doctorProfile: { pwzNumber: doctor.doctorProfile.pwzNumber },
    })
    expect(list.find(({ email }) => email === demoAccounts.reviewer.email)).toBeDefined()
  })

  it('the password is stored as a hash and the email is normalized', async () => {
    const input = { ...reviewerInput(), email: uniqueEmail('Wielkie.Litery') }

    const user = await create(input)

    expect(user.email).toBe(input.email.toLowerCase())
    createdEmails.push(user.email)
    const stored = await db.query.users.findFirst({ where: eq(schema.users.id, user.id) })
    expect(stored!.passwordHash).not.toContain(input.password)
    expect(stored!.passwordHash.length).toBeGreaterThan(40)
  })

  it('an email or a PWZ number that is already taken is refused', async () => {
    const existing = await create(doctorInput())

    const sameEmail = await api('admin', 'POST', '/users', {
      ...reviewerInput(),
      email: existing.email.toUpperCase(),
    })
    const samePwz = await api('admin', 'POST', '/users', {
      ...doctorInput(),
      pwzNumber: existing.doctorProfile.pwzNumber,
    })

    expect(sameEmail.status).toBe(409)
    expect((await sameEmail.json()).data).toEqual({ field: 'email' })
    expect(samePwz.status).toBe(409)
    expect((await samePwz.json()).data).toEqual({ field: 'pwzNumber' })
  })

  it.each([
    ['a PWZ number with a wrong check digit', { pwzNumber: '1234567' }, 'pwzNumber'],
    ['no specialization', { specializationIds: [] }, 'specializationIds'],
    ['a short password', { password: 'krótkie' }, 'password'],
    ['a missing last name', { lastName: ' ' }, 'lastName'],
  ])('a doctor with %s is refused', async (_, override, field) => {
    const response = await api('admin', 'POST', '/users', { ...doctorInput(), ...override })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0])).toEqual([field])
  })

  it('a reviewer without a first and last name is refused', async () => {
    const response = await api('admin', 'POST', '/users', {
      ...reviewerInput(),
      firstName: '',
      lastName: undefined,
    })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0]).sort()).toEqual([
      'firstName',
      'lastName',
    ])
  })

  it('an unknown specialization is refused', async () => {
    const response = await api('admin', 'POST', '/users', {
      ...doctorInput(),
      specializationIds: [crypto.randomUUID()],
    })

    expect(response.status).toBe(422)
  })
})

describe('deactivating accounts', () => {
  it('a deactivated doctor cannot log in and loses the open session', async () => {
    const input = doctorInput()
    const doctor = await create(input)
    const session = await login(input.email, input.password)

    const response = await api('admin', 'PATCH', `/users/${doctor.id}`, { isActive: false })

    expect(response.status).toBe(200)
    expect((await response.json()).isActive).toBe(false)
    expect(await loginStatus(input.email)).toBe(403)
    expect((await request(session, 'GET', '/api/panel/articles')).status).toBe(401)
  })

  it('a deactivated account can be activated again', async () => {
    const input = reviewerInput()
    const reviewer = await create(input)
    await api('admin', 'PATCH', `/users/${reviewer.id}`, { isActive: false })

    const response = await api('admin', 'PATCH', `/users/${reviewer.id}`, { isActive: true })

    expect(response.status).toBe(200)
    expect(await loginStatus(input.email)).toBe(200)
  })

  it('the admin cannot deactivate their own account', async () => {
    const admin = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.admin.email),
    })

    const response = await api('admin', 'PATCH', `/users/${admin!.id}`, { isActive: false })

    expect(response.status).toBe(409)
    expect(await loginStatus(demoAccounts.admin.email, DEMO_PASSWORD)).toBe(200)
  })

  it.each([crypto.randomUUID(), 'not-a-uuid'])('an unknown id %s gives 404', async (id) => {
    expect((await api('admin', 'PATCH', `/users/${id}`, { isActive: false })).status).toBe(404)
  })

  it('an invalid status body is refused', async () => {
    const reviewer = await create(reviewerInput())

    const response = await api('admin', 'PATCH', `/users/${reviewer.id}`, { isActive: 'nie' })

    expect(response.status).toBe(422)
  })
})

async function articleOf(doctorProfileId: string, status: 'published' | 'rejected') {
  const category = await db.query.articleCategories.findFirst({ columns: { id: true } })
  const [article] = await db
    .insert(schema.articles)
    .values({
      doctorId: doctorProfileId,
      categoryId: category!.id,
      title: 'Nadciśnienie u młodych dorosłych',
      slug: `nadcisnienie-${crypto.randomUUID()}`,
      content: { type: 'doc', content: [] },
      status,
      publishedAt: status === 'published' ? new Date() : null,
    })
    .returning()
  createdArticles.push(article!.id)
  return article!
}

async function review(articleId: string, reviewerId: string) {
  await db.insert(schema.reviews).values({ articleId, reviewerId, decision: 'approved' })
}

async function storedUser(id: string) {
  return db.query.users.findFirst({ where: eq(schema.users.id, id) })
}

describe('deleting accounts', () => {
  it('a deleted doctor disappears with their articles, review history and profile', async () => {
    const input = doctorInput()
    const doctor = await create(input)
    const session = await login(input.email, input.password)
    const published = await articleOf(doctor.doctorProfile.id, 'published')
    const rejected = await articleOf(doctor.doctorProfile.id, 'rejected')
    const reviewer = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.reviewer.email),
    })
    await review(published.id, reviewer!.id)

    const response = await api('admin', 'DELETE', `/users/${doctor.id}`)

    expect(response.status).toBe(204)
    expect(await storedUser(doctor.id)).toBeUndefined()
    expect(
      await db.$count(schema.articles, inArray(schema.articles.id, [published.id, rejected.id])),
    ).toBe(0)
    expect(await db.$count(schema.reviews, eq(schema.reviews.articleId, published.id))).toBe(0)
    expect((await request(null, 'GET', `/api/articles/${published.slug}`)).status).toBe(404)
    expect(await loginStatus(input.email)).toBe(401)
    expect((await request(session, 'GET', '/api/panel/articles')).status).toBe(401)
  })

  it("a deleted doctor's email and PWZ number can be used for a new account", async () => {
    const input = doctorInput()
    const doctor = await create(input)

    await api('admin', 'DELETE', `/users/${doctor.id}`)

    expect((await api('admin', 'POST', '/users', input)).status).toBe(201)
  })

  it('a reviewer with review history is anonymized and the history keeps its author', async () => {
    const input = reviewerInput()
    const reviewer = await create(input)
    const session = await login(input.email, input.password)
    const author = await create(doctorInput())
    const article = await articleOf(author.doctorProfile.id, 'published')
    await review(article.id, reviewer.id)

    const response = await api('admin', 'DELETE', `/users/${reviewer.id}`)

    expect(response.status).toBe(204)
    anonymized.push(reviewer.id)
    const stored = await storedUser(reviewer.id)
    expect(stored).toMatchObject({
      email: `deleted-${reviewer.id}@deleted.invalid`,
      firstName: 'Usunięte',
      lastName: 'konto',
      avatarUrl: null,
      isActive: false,
      deletedAt: expect.any(Date),
    })
    expect(await db.$count(schema.reviews, eq(schema.reviews.reviewerId, reviewer.id))).toBe(1)
    expect(await loginStatus(input.email)).toBe(401)
    expect((await request(session, 'GET', '/api/panel/reviews')).status).toBe(401)
  })

  it('an anonymized account is hidden from the admin and cannot be brought back', async () => {
    const reviewer = await create(reviewerInput())
    const author = await create(doctorInput())
    await review((await articleOf(author.doctorProfile.id, 'published')).id, reviewer.id)
    await api('admin', 'DELETE', `/users/${reviewer.id}`)
    anonymized.push(reviewer.id)

    const list: { id: string }[] = await (await api('admin', 'GET', '/users')).json()

    expect(list.find(({ id }) => id === reviewer.id)).toBeUndefined()
    expect((await api('admin', 'PATCH', `/users/${reviewer.id}`, { isActive: true })).status).toBe(
      404,
    )
    expect((await api('admin', 'GET', `/users/${reviewer.id}/profile`)).status).toBe(404)
    expect((await api('admin', 'DELETE', `/users/${reviewer.id}`)).status).toBe(404)
  })

  it('a reviewer without review history is removed completely', async () => {
    const reviewer = await create(reviewerInput())

    expect((await api('admin', 'DELETE', `/users/${reviewer.id}`)).status).toBe(204)

    expect(await storedUser(reviewer.id)).toBeUndefined()
  })

  it('the admin cannot delete their own account', async () => {
    const admin = await db.query.users.findFirst({
      where: eq(schema.users.email, demoAccounts.admin.email),
    })

    expect((await api('admin', 'DELETE', `/users/${admin!.id}`)).status).toBe(409)
    expect(await storedUser(admin!.id)).toMatchObject({ deletedAt: null, isActive: true })
  })

  it.each([crypto.randomUUID(), 'not-a-uuid'])(
    'deleting an unknown id %s gives 404',
    async (id) => {
      expect((await api('admin', 'DELETE', `/users/${id}`)).status).toBe(404)
    },
  )
})

describe('access', () => {
  it.each(['doctor', 'reviewer'] as const)(
    '%s cannot list, create, deactivate or delete accounts',
    async (account) => {
      const target = await db.query.users.findFirst({
        where: eq(schema.users.email, demoAccounts.otherDoctor.email),
      })

      expect((await api(account, 'GET', '/users')).status).toBe(403)
      expect((await api(account, 'GET', '/specializations')).status).toBe(403)
      expect((await api(account, 'POST', '/users', reviewerInput())).status).toBe(403)
      expect(
        (await api(account, 'PATCH', `/users/${target!.id}`, { isActive: false })).status,
      ).toBe(403)
      expect((await api(account, 'DELETE', `/users/${target!.id}`)).status).toBe(403)
      expect(await loginStatus(demoAccounts.otherDoctor.email, DEMO_PASSWORD)).toBe(200)
    },
  )

  it('without a session the account endpoints answer 401', async () => {
    expect((await api(null, 'GET', '/users')).status).toBe(401)
    expect((await api(null, 'GET', '/specializations')).status).toBe(401)
    expect((await api(null, 'POST', '/users', reviewerInput())).status).toBe(401)
    expect(
      (await api(null, 'PATCH', `/users/${crypto.randomUUID()}`, { isActive: false })).status,
    ).toBe(401)
    expect((await api(null, 'DELETE', `/users/${crypto.randomUUID()}`)).status).toBe(401)
  })
})
