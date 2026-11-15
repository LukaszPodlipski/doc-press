import { fileURLToPath } from 'node:url'
import { setup } from '@nuxt/test-utils/e2e'
import { describe, expect, it } from 'vitest'
import { demoAccounts } from '../../shared/demo-accounts'
import { login, request } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

describe('taxonomy', () => {
  it('FR6: a doctor gets categories and tags sorted by Polish names', async () => {
    const response = await request(
      await login(demoAccounts.doctor.email),
      'GET',
      '/api/panel/taxonomy',
    )

    expect(response.status).toBe(200)
    const { categories, tags } = await response.json()
    for (const list of [categories, tags]) {
      expect(list.length).toBeGreaterThan(0)
      expect(Object.keys(list[0]).sort()).toEqual(['id', 'name'])
      const names = list.map(({ name }: { name: string }) => name)
      expect(names).toEqual([...names].sort(new Intl.Collator('pl').compare))
    }
  })

  it('NFR3: only a doctor can read it', async () => {
    const reviewer = await login(demoAccounts.reviewer.email)

    expect((await request(reviewer, 'GET', '/api/panel/taxonomy')).status).toBe(403)
    expect((await request(null, 'GET', '/api/panel/taxonomy')).status).toBe(401)
  })
})
