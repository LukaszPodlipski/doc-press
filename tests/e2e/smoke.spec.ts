import { expect, test } from '@playwright/test'

test('1: strona główna jest renderowana po stronie serwera', async ({ request }) => {
  const response = await request.get('/')
  expect(response.ok()).toBe(true)
  expect(await response.text()).toContain('doc-press')
})

test('8: aplikacja i baza danych działają', async ({ request }) => {
  const response = await request.get('/api/health')
  expect(response.ok()).toBe(true)
  expect(await response.json()).toEqual({ status: 'ok', database: 'ok' })
})
