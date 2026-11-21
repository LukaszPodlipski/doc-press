import { expect, test, type Page } from '@playwright/test'
import { createArticle, gotoHydrated, REVIEWER_COMMENT, storageStatePath } from './helpers'

function article(page: Page, title: string) {
  return page
    .getByRole('list', { name: 'Artykuły' })
    .getByRole('listitem')
    .filter({ hasText: title })
}

test.describe('doctor', () => {
  test.use({ storageState: storageStatePath('doctor') })

  test('FR4: a rejected article shows the reviewer comment in the list', async ({ page }) => {
    const { title } = await createArticle('rejected')

    await gotoHydrated(page, '/panel/articles')
    await page.getByRole('tab', { name: /Do poprawy/ }).click()

    const row = article(page, title)
    await expect(row.getByText('Do poprawy', { exact: true })).toBeVisible()
    await expect(row.getByText(REVIEWER_COMMENT)).toBeVisible()
  })

  test('FR2: a doctor sends a rejected article back to review', async ({ page }) => {
    const { title } = await createArticle('rejected')

    await gotoHydrated(page, '/panel/articles')
    await article(page, title).getByRole('button', { name: 'Wyślij do recenzji' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Wyślij do recenzji' }).click()

    await expect(page.getByText('Wysłano do recenzji', { exact: true })).toBeVisible()
    await page.getByRole('tab', { name: /W recenzji/ }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  })

  test('FR1: a doctor deletes a draft after confirming', async ({ page }) => {
    const { title } = await createArticle('draft')

    await gotoHydrated(page, '/panel/articles')
    await article(page, title).getByRole('button', { name: 'Usuń szkic' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń szkic' }).click()

    await expect(page.getByText('Usunięto szkic', { exact: true })).toBeVisible()
    await expect(page.getByRole('heading', { name: title })).toBeHidden()
  })
})

test.describe('reviewer', () => {
  test.use({ storageState: storageStatePath('reviewer') })

  test("NFR3: a reviewer opening the doctor's list is sent to the review queue", async ({
    page,
  }) => {
    await page.goto('/panel/articles')

    await page.waitForURL('/panel/reviews')
    await expect(page.getByRole('heading', { name: 'Moje artykuły' })).toBeHidden()
  })
})
