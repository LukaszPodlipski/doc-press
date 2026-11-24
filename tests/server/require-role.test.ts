import { fileURLToPath } from 'node:url'
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { setup } from '@nuxt/test-utils/e2e'
import { eq } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DEMO_PASSWORD } from '../../shared/demo-accounts'
import { connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

// own account, so deactivating it can't break tests running in parallel
const email = `require-role-${crypto.randomUUID()}@test.local`
let userId: string

beforeAll(async () => {
  const [user] = await db
    .insert(schema.users)
    .values({
      email,
      passwordHash: await new Hash(new Scrypt({})).make(DEMO_PASSWORD),
      firstName: 'Test',
      lastName: 'Recenzent',
      role: 'reviewer',
    })
    .returning({ id: schema.users.id })
  userId = user!.id
})

afterAll(async () => {
  await db.delete(schema.users).where(eq(schema.users.id, userId))
  await close()
})

function updateUser(values: Partial<typeof schema.users.$inferInsert>) {
  return db.update(schema.users).set(values).where(eq(schema.users.id, userId))
}

describe('requireRole', () => {
  it('NFR3: a role change takes effect without logging in again', async () => {
    await updateUser({ role: 'reviewer', isActive: true })
    const cookie = await login(email)
    expect((await request(cookie, 'GET', '/api/panel/reviews')).status).toBe(200)

    await updateUser({ role: 'doctor' })

    expect((await request(cookie, 'GET', '/api/panel/reviews')).status).toBe(403)
  })

  it('FR7, NFR2: a deactivated account loses access at once and its session is cleared', async () => {
    await updateUser({ role: 'reviewer', isActive: true })
    const cookie = await login(email)

    await updateUser({ isActive: false })
    const response = await request(cookie, 'GET', '/api/panel/reviews')

    expect(response.status).toBe(401)
    const cleared = response.headers
      .getSetCookie()
      .find((header) => header.startsWith('nuxt-session='))
    expect(cleared?.split(';')[0]).toBe('nuxt-session=')
  })

  it('FR7: the session endpoint stops reporting a deactivated or changed account', async () => {
    await updateUser({ role: 'reviewer', isActive: true })
    const cookie = await login(email)

    await updateUser({ role: 'doctor' })
    const changed = await request(cookie, 'GET', '/api/_auth/session')
    expect((await changed.json()).user).toMatchObject({ role: 'doctor' })

    await updateUser({ isActive: false })
    expect((await request(cookie, 'GET', '/api/_auth/session')).status).toBe(401)
  })
})
