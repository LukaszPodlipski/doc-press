import { expect, test } from '@playwright/test'

test('NFR1: home page is rendered on the server', async ({ request }) => {
  const response = await request.get('/')
  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('DocPress')
})

test('NFR8: app and database are up', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.ok()).toBe(true)
  expect(await response.json()).toEqual({ status: 'ok', database: 'ok' })
})
