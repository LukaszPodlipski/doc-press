import { fileURLToPath } from 'node:url'
import { setup } from '@nuxt/test-utils/e2e'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import { connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

const cookies = {} as Record<DemoAccount, string>
let original: { title: string; description: string }

beforeAll(async () => {
  for (const account of ['admin', 'doctor', 'reviewer'] as const) {
    cookies[account] = await login(demoAccounts[account].email)
  }
  original = await (await request(null, 'GET', '/api/landing')).json()
})

afterAll(async () => {
  await db.update(schema.landingPage).set(original)
  await close()
})

function save(account: DemoAccount | null, body: unknown) {
  return request(account && cookies[account], 'PUT', '/api/panel/admin/landing', body)
}

describe('home page content', () => {
  it('the admin changes the title and description of the home page', async () => {
    const content = {
      title: `Zdrowie od lekarzy ${crypto.randomUUID().slice(0, 8)}`,
      description: 'Każdy artykuł przeszedł recenzję.',
    }

    const response = await save('admin', { ...content, title: `  ${content.title}  ` })

    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject(content)
    expect(await (await request(null, 'GET', '/api/landing')).json()).toEqual(content)
  })

  it('the admin reads the content with the time of the last change', async () => {
    const response = await request(cookies.admin, 'GET', '/api/panel/admin/landing')

    expect(response.status).toBe(200)
    const landing = await response.json()
    expect(landing.title).toBeTruthy()
    expect(Date.parse(landing.updatedAt)).not.toBeNaN()
  })

  it('the public endpoint returns only the title and description', async () => {
    const landing = await (await request(null, 'GET', '/api/landing')).json()

    expect(Object.keys(landing).sort()).toEqual(['description', 'title'])
  })

  it.each([
    ['an empty title', { title: '   ' }, 'title'],
    ['a title over 120 characters', { title: 'a'.repeat(121) }, 'title'],
    ['a description over 300 characters', { description: 'a'.repeat(301) }, 'description'],
    ['a missing description', { description: undefined }, 'description'],
  ])('%s is refused', async (_, override, field) => {
    const response = await save('admin', { ...original, ...override })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0])).toEqual([field])
  })
})

describe('access', () => {
  it.each(['doctor', 'reviewer'] as const)('%s cannot change the home page', async (account) => {
    expect((await save(account, original)).status).toBe(403)
    expect((await request(cookies[account], 'GET', '/api/panel/admin/landing')).status).toBe(403)
  })

  it('without a session the home page cannot be changed', async () => {
    expect((await save(null, original)).status).toBe(401)
    expect((await request(null, 'GET', '/api/panel/admin/landing')).status).toBe(401)
  })
})
