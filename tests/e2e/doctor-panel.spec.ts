import { expect, test, type Page } from '@playwright/test'
import { gotoHydrated, storageStatePath } from './helpers'

function articles(page: Page) {
  return page.getByRole('list', { name: 'Artykuły' }).getByRole('listitem')
}

test.describe('doctor', () => {
  test.use({ storageState: storageStatePath('doctor') })

  test('FR4: a rejected article shows the reviewer comment in the list', async ({ page }) => {
    await gotoHydrated(page, '/panel/articles')
    await page.getByRole('tab', { name: /Do poprawy/ }).click()

    const article = articles(page).first()
    await expect(article.getByText('Do poprawy', { exact: true })).toBeVisible()
    await expect(article.getByText('Uwagi recenzenta')).toBeVisible()
  })

  test('FR2: a doctor sends a rejected article back to review', async ({ page }) => {
    await gotoHydrated(page, '/panel/articles')
    await page.getByRole('tab', { name: /Do poprawy/ }).click()
    const article = articles(page).first()
    const title = (await article.getByRole('heading').textContent())!.trim()

    await article.getByRole('button', { name: 'Wyślij do recenzji' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Wyślij do recenzji' }).click()

    await expect(page.getByText('Wysłano do recenzji')).toBeVisible()
    await page.getByRole('tab', { name: /W recenzji/ }).click()
    await expect(page.getByRole('heading', { name: title })).toBeVisible()
  })

  test('FR1: a doctor deletes a draft after confirming', async ({ page }) => {
    await gotoHydrated(page, '/panel/articles')
    await page.getByRole('tab', { name: /Szkice/ }).click()
    const draft = articles(page).first()
    const title = (await draft.getByRole('heading').textContent())!.trim()

    await draft.getByRole('button', { name: 'Usuń szkic' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń szkic' }).click()

    await expect(page.getByText('Usunięto szkic')).toBeVisible()
    await expect(page.getByRole('heading', { name: title })).toBeHidden()
  })
})

test.describe('reviewer', () => {
  test.use({ storageState: storageStatePath('reviewer') })

  test("NFR3: a reviewer opening the doctor's list is sent back to the panel", async ({ page }) => {
    await page.goto('/panel/articles')

    await page.waitForURL('/panel')
    await expect(page.getByRole('heading', { name: 'Moje artykuły' })).toBeHidden()
  })
})
