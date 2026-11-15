import { expect, test, type Page } from '@playwright/test'
import { createArticle, gotoHydrated, REVIEWER_COMMENT, storageStatePath } from './helpers'

test.use({ storageState: storageStatePath('doctor') })

function body(page: Page) {
  return page.getByRole('textbox', { name: 'Treść artykułu' })
}

test('FR1, FR6: a doctor writes a new draft with a heading from the slash menu', async ({
  page,
}) => {
  const title = `E2E ${crypto.randomUUID().slice(0, 8)} Przygotowanie do badania krwi`

  await gotoHydrated(page, '/panel/articles')
  await page.getByRole('link', { name: 'Nowy artykuł' }).click()
  await page.getByRole('textbox', { name: 'Tytuł' }).fill(title)
  await page.getByRole('combobox', { name: 'Kategoria' }).click()
  await page.getByRole('option', { name: 'Badania laboratoryjne' }).click()

  await body(page).click()
  await page.keyboard.type('Na badanie przychodzi się na czczo.')
  await page.keyboard.press('Enter')
  await page.keyboard.type('/')
  await page.getByRole('option', { name: 'Nagłówek', exact: true }).click()
  await page.keyboard.type('Co zabrać ze sobą')

  await page.getByRole('button', { name: 'Zapisz szkic' }).click()

  await page.waitForURL(/\/panel\/articles\/[0-9a-f-]{36}$/)
  await expect(page.getByText('Zapisano szkic', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('textbox', { name: 'Tytuł' })).toHaveValue(title)
  await expect(page.getByRole('combobox', { name: 'Kategoria' })).toHaveText(
    'Badania laboratoryjne',
  )
  await expect(body(page).getByRole('heading', { level: 2 })).toHaveText('Co zabrać ze sobą')
})

test('FR1: a draft needs a title and a category before it is saved', async ({ page }) => {
  await gotoHydrated(page, '/panel/articles/new')

  await page.getByRole('button', { name: 'Zapisz szkic' }).click()

  await expect(page.getByText('Tytuł musi mieć co najmniej 3 znaki')).toBeVisible()
  await expect(page.getByText('Wybierz kategorię').last()).toBeVisible()
  await expect(page).toHaveURL('/panel/articles/new')
})

test('FR4, FR2: a doctor revises a rejected article under the reviewer comment and resubmits it', async ({
  page,
}) => {
  const { id, title } = await createArticle('rejected')
  const revised = `${title} – poprawiony`

  await gotoHydrated(page, `/panel/articles/${id}`)
  await expect(page.getByText(REVIEWER_COMMENT)).toBeVisible()
  await page.getByRole('textbox', { name: 'Tytuł' }).fill(revised)
  await expect(page.getByText('Masz niezapisane zmiany')).toBeVisible()

  await page.getByRole('button', { name: 'Wyślij do recenzji' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Niezapisane zmiany zostaną najpierw zapisane.')
  await dialog.getByRole('button', { name: 'Wyślij do recenzji' }).click()

  await page.waitForURL('/panel/articles')
  await page.getByRole('tab', { name: /W recenzji/ }).click()
  await expect(page.getByRole('heading', { name: revised })).toBeVisible()
})

test('NFR4: an article in review opens read-only, without editing actions', async ({ page }) => {
  const { id, title } = await createArticle('in_review')

  await gotoHydrated(page, `/panel/articles/${id}`)

  await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible()
  await expect(page.getByText('Czeka na decyzję recenzenta')).toBeVisible()
  await expect(body(page)).toHaveAttribute('contenteditable', 'false')
  await expect(page.getByRole('toolbar', { name: 'Formatowanie' })).toBeHidden()
  await expect(page.getByRole('button', { name: /Zapisz|Wyślij do recenzji/ })).toHaveCount(0)
})
