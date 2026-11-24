// Runs against a built server and the seeded database (`pnpm db:seed --reset`).
import { fileURLToPath } from 'node:url'
import { $fetch, fetch, setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'
import { DEMO_PASSWORD, demoAccounts } from '../../shared/demo-accounts'

try {
  process.loadEnvFile()
} catch {
  // no .env file: rely on the environment (CI)
}

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

function login(body: unknown) {
  return fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function sessionCookie(response: Response) {
  return response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith('nuxt-session='))
    ?.split(';')[0]
}

describe('POST /api/auth/login', () => {
  it.each(['admin', 'doctor', 'reviewer'] as const)(
    'FR9: %s logs in and gets a session with their role and name',
    async (account) => {
      const { email, role, firstName, lastName } = demoAccounts[account]
      const response = await login({ email, password: DEMO_PASSWORD })

      expect(response.status).toBe(200)
      const user = await response.json()
      expect(user).toEqual({ id: expect.any(String), email, firstName, lastName, role })
      expect(sessionCookie(response)).toBeDefined()
    },
  )

  it('NFR2: the session cookie is httpOnly and the response never contains the password hash', async () => {
    const response = await login({ email: demoAccounts.doctor.email, password: DEMO_PASSWORD })

    const cookie = response.headers.getSetCookie().find((c) => c.startsWith('nuxt-session='))
    expect(cookie).toMatch(/HttpOnly/i)
    expect(JSON.stringify(await response.json())).not.toMatch(/password|scrypt/i)
  })

  it('NFR2: the session returned by the cookie belongs to the logged-in user', async () => {
    const response = await login({ email: demoAccounts.reviewer.email, password: DEMO_PASSWORD })

    const session = await $fetch<{ user: { email: string; role: string } }>('/api/_auth/session', {
      headers: { cookie: sessionCookie(response)! },
    })
    expect(session.user).toMatchObject({ email: demoAccounts.reviewer.email, role: 'reviewer' })
  })

  it('NFR2: email is matched case-insensitively and trimmed', async () => {
    const response = await login({ email: '  LEKARZ@demo.local ', password: DEMO_PASSWORD })

    expect(response.status).toBe(200)
  })

  it('NFR2: a wrong password is rejected with 401 and no session', async () => {
    const response = await login({ email: demoAccounts.doctor.email, password: 'wrong-password' })

    expect(response.status).toBe(401)
    expect(sessionCookie(response)).toBeUndefined()
  })

  it('NFR2: an unknown email gets the same 401 as a wrong password', async () => {
    const unknown = await login({ email: 'nobody@demo.local', password: DEMO_PASSWORD })
    const wrongPassword = await login({ email: demoAccounts.doctor.email, password: 'wrong' })

    expect(unknown.status).toBe(401)
    expect((await unknown.json()).message).toBe((await wrongPassword.json()).message)
  })

  it('FR7: a deactivated account cannot log in', async () => {
    const response = await login({
      email: demoAccounts.inactiveDoctor.email,
      password: DEMO_PASSWORD,
    })

    expect(response.status).toBe(403)
    expect(sessionCookie(response)).toBeUndefined()
  })

  it('NFR2: invalid input is rejected with 422', async () => {
    const response = await login({ email: 'not-an-email', password: '' })

    expect(response.status).toBe(422)
    const body = await response.json()
    expect(body.data.issues.map((issue: { path: string[] }) => issue.path[0])).toEqual([
      'email',
      'password',
    ])
  })
})
