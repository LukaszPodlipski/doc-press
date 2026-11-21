import { expect, test, type Page } from '@playwright/test'
import { createArticle, gotoHydrated, storageStatePath } from './helpers'

function row(page: Page, title: string) {
  return page.getByRole('row').filter({ has: page.getByRole('link', { name: title }) })
}

test.describe('admin', () => {
  test.use({ storageState: storageStatePath('admin') })

  test('FR15: the admin finds any article by title and status', async ({ page }) => {
    const { title } = await createArticle('in_review')

    await gotoHydrated(page, '/panel/admin/articles')
    await page.getByLabel('Szukaj po tytule').fill(title)

    await expect(row(page, title)).toContainText('dr n. med. Anna Nowicka')
    await page.getByRole('tab', { name: /^W recenzji/ }).click()
    await expect(row(page, title)).toBeVisible()
    await page.getByRole('tab', { name: /^Szkice/ }).click()
    await expect(row(page, title)).toHaveCount(0)
    await expect(page.getByText('Żaden artykuł nie pasuje do filtrów.')).toBeVisible()
  })

  test('FR15: the admin edits a published article and it stays published', async ({ page }) => {
    const { id, title } = await createArticle('published')
    const edited = `${title} – poprawka redakcji`

    await gotoHydrated(page, '/panel/admin/articles')
    await page.getByLabel('Szukaj po tytule').fill(title)
    await page.getByRole('link', { name: title }).click()
    await page.waitForURL(`/panel/admin/articles/${id}`)
    await expect(page.getByText('Artykuł jest opublikowany')).toBeVisible()

    await page.getByLabel('Tytuł').fill(edited)
    await page.getByRole('button', { name: 'Zapisz' }).click()
    await expect(page.getByText('Zapisano zmiany', { exact: true })).toBeVisible()

    await gotoHydrated(page, `/panel/admin/articles/${id}`)
    await expect(page.getByLabel('Tytuł')).toHaveValue(edited)
    await expect(page.getByText('Opublikowany', { exact: true })).toBeVisible()
  })

  test('FR3, FR15: the admin reviews an article from its page', async ({ page }) => {
    const { id, title } = await createArticle('in_review')

    await gotoHydrated(page, `/panel/admin/articles/${id}`)
    await page.getByRole('link', { name: 'Recenzuj' }).click()
    await page.waitForURL(`/panel/reviews/${id}`)
    await page.getByRole('button', { name: 'Zatwierdź', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Zatwierdź i opublikuj' }).click()

    await expect(page.getByText('Opublikowano artykuł', { exact: true })).toBeVisible()
    await page.waitForURL('/panel/admin/articles')
    await page.getByLabel('Szukaj po tytule').fill(title)
    await expect(row(page, title)).toContainText('Opublikowany')
  })

  test('NFR3: the admin opening the review queue lands on the article list', async ({ page }) => {
    await page.goto('/panel/reviews')

    await page.waitForURL('/panel/admin/articles')
    await expect(page.getByRole('heading', { name: 'Artykuły' })).toBeVisible()
  })
})

for (const account of ['doctor', 'reviewer'] as const) {
  test.describe(account, () => {
    test.use({ storageState: storageStatePath(account) })

    test(`NFR3: a ${account} opening the admin article list is sent to their panel`, async ({
      page,
    }) => {
      await page.goto('/panel/admin/articles')

      await page.waitForURL(account === 'doctor' ? '/panel/articles' : '/panel/reviews')
      await expect(page.getByRole('heading', { name: 'Artykuły', exact: true })).toBeHidden()
    })
  })
}
