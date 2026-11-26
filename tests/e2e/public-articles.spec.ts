import { expect, test } from '@playwright/test'
import { apiAs, createArticle, gotoHydrated, ok } from './helpers'

async function publishArticle() {
  const article = await createArticle('in_review')
  const reviewer = await apiAs('reviewer')
  await ok(
    reviewer.post(`/api/panel/reviews/${article.id}/decision`, { data: { decision: 'approved' } }),
  )
  await reviewer.dispose()
  return article
}

test('an approved article appears on the public list and opens with its author stamp', async ({
  page,
}) => {
  const { title } = await publishArticle()

  await gotoHydrated(page, '/articles')
  await page.getByRole('link', { name: title }).click()

  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
  await expect(page.getByText('Treść testowa.')).toBeVisible()
  await expect(
    page.getByRole('link', { name: /^Profil autora: dr n\. med\.\sAnna Nowicka/ }),
  ).toBeVisible()
  await expect(page.getByText('PWZ', { exact: false }).first()).toBeVisible()
})

test('the article page arrives fully rendered from the server', async ({ request }) => {
  const list = await (await request.get('/api/articles?limit=1')).json()
  const [article] = list.items

  const response = await request.get(`/articles/${article.slug}`)
  const html = await response.text()

  expect(response.ok()).toBe(true)
  expect(html).toMatch(/<title>[^<]+ · DocPress<\/title>/)
  expect(html).toMatch(/<meta name="description" content="[^"]+">/)
  expect(html).toContain(`PWZ</abbr> ${article.doctor.pwz}`)
  expect(html).toMatch(/<div class="article-body[^"]*"[^>]*><p>/)
})

test('a draft is not reachable by its address', async ({ page }) => {
  const { title } = await createArticle('draft')

  const response = await page.goto(`/articles/${title.toLowerCase().replaceAll(' ', '-')}`)

  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { name: 'Nie znaleźliśmy tej strony' })).toBeVisible()
})

test('picking a section narrows the article list', async ({ page, request }) => {
  const { total } = await (await request.get('/api/articles?category=hormony')).json()
  await gotoHydrated(page, '/articles')
  const sections = page.getByRole('navigation', { name: 'Działy' })

  await sections.getByRole('link', { name: /^Hormony/ }).click()

  await page.waitForURL('/articles?category=hormony')
  await expect(page.getByRole('heading', { level: 1, name: 'Hormony' })).toBeVisible()
  await expect(sections.getByRole('link', { name: /^Hormony/ })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(total)
})

test('the home page lists the latest published articles', async ({ page, request }) => {
  const list = await (await request.get('/api/articles?limit=5')).json()

  await gotoHydrated(page, '/')

  const latest = page.getByRole('region', { name: 'Najnowsze artykuły' })
  for (const { title } of list.items) {
    await expect(latest.getByRole('link', { name: title })).toBeVisible()
  }
})
