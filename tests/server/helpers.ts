import { fetch } from '@nuxt/test-utils/e2e'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { DEMO_PASSWORD } from '../../shared/demo-accounts'
import * as schema from '../../server/db/schema'

try {
  process.loadEnvFile()
} catch {
  // no .env file: rely on the environment
}

export { schema }

export function connectDb() {
  const client = postgres(process.env.NUXT_DATABASE_URL!, { max: 2, onnotice: () => {} })
  return { db: drizzle(client, { schema, casing: 'snake_case' }), close: () => client.end() }
}

export async function login(email: string, password = DEMO_PASSWORD) {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok) {
    throw new Error(`login as ${email} failed with ${response.status}`)
  }
  return response.headers
    .getSetCookie()
    .find((cookie) => cookie.startsWith('nuxt-session='))!
    .split(';')[0]!
}

export function request(cookie: string | null, method: string, path: string, body?: unknown) {
  return fetch(path, {
    method,
    headers: {
      ...(cookie && { cookie }),
      ...(body !== undefined && { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export function articleBody(title: string, categoryId: string, tagIds: string[] = []) {
  return {
    title,
    categoryId,
    tagIds,
    content: {
      type: 'doc',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Usiądź i odpocznij.' }] }],
    },
  }
}
