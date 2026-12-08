import { expect, test, type Page } from '@playwright/test'
import { createArticle, gotoHydrated, storageStatePath } from './helpers'

function row(page: Page, title: string) {
  return page.getByRole('row').filter({ has: page.getByRole('link', { name: title }) })
}

test.describe('admin', () => {
  test.use({ storageState: storageStatePath('admin') })

  test('the admin finds any article by title and status', async ({ page }) => {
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

  test('the admin edits a published article and it stays published', async ({ page }) => {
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

  test('the admin reviews an article from its page', async ({ page }) => {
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

  test('the row menu of a published article opens its public page and deletes it', async ({
    page,
  }) => {
    const { title } = await createArticle('published')

    await gotoHydrated(page, '/panel/admin/articles')
    await page.getByLabel('Szukaj po tytule').fill(title)
    await row(page, title)
      .getByRole('button', { name: `Akcje: ${title}` })
      .click()
    const [publicPage] = await Promise.all([
      page.context().waitForEvent('page'),
      page.getByRole('menuitem', { name: 'Widok publiczny' }).click(),
    ])
    await expect(publicPage.getByRole('heading', { level: 1 })).toHaveText(title)
    await publicPage.close()

    await row(page, title)
      .getByRole('button', { name: `Akcje: ${title}` })
      .click()
    await page.getByRole('menuitem', { name: 'Usuń' }).click()
    await expect(page.getByRole('dialog')).toContainText('Zniknie też ze strony publicznej.')
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń artykuł' }).click()

    await expect(page.getByText('Usunięto artykuł', { exact: true })).toBeVisible()
    await expect(row(page, title)).toHaveCount(0)
  })

  test('a draft has no public view and is deleted from its page', async ({ page }) => {
    const { id, title } = await createArticle('draft')

    await gotoHydrated(page, `/panel/admin/articles/${id}`)
    await expect(page.getByRole('link', { name: 'Widok publiczny' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Usuń', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń artykuł' }).click()

    await page.waitForURL('/panel/admin/articles')
    await page.getByLabel('Szukaj po tytule').fill(title)
    await expect(row(page, title)).toHaveCount(0)
  })

  test('the row menu of an article in review leads to its review', async ({ page }) => {
    const { id, title } = await createArticle('in_review')

    await gotoHydrated(page, '/panel/admin/articles')
    await page.getByLabel('Szukaj po tytule').fill(title)
    await row(page, title)
      .getByRole('button', { name: `Akcje: ${title}` })
      .click()
    await page.getByRole('menuitem', { name: 'Recenzuj' }).click()

    await page.waitForURL(`/panel/reviews/${id}`)
    await expect(page.getByRole('button', { name: 'Zatwierdź', exact: true })).toBeVisible()
  })

  test('the admin opening the review queue lands on the article list', async ({ page }) => {
    await page.goto('/panel/reviews')

    await page.waitForURL('/panel/admin/articles')
    await expect(page.getByRole('heading', { name: 'Artykuły' })).toBeVisible()
  })
})

for (const account of ['doctor', 'reviewer'] as const) {
  test.describe(account, () => {
    test.use({ storageState: storageStatePath(account) })

    test(`a ${account} opening the admin article list is sent to their panel`, async ({ page }) => {
      await page.goto('/panel/admin/articles')

      await page.waitForURL(account === 'doctor' ? '/panel/articles' : '/panel/reviews')
      await expect(page.getByRole('heading', { name: 'Artykuły', exact: true })).toBeHidden()
    })
  })
}
