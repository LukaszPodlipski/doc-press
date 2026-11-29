import { expect, test, type Page } from '@playwright/test'
import { createArticle, gotoHydrated, storageStatePath } from './helpers'

const COMMENT = 'Proszę dodać źródła do zaleceń dotyczących dawkowania.'

function queued(page: Page, title: string) {
  return page
    .getByRole('list', { name: 'Artykuły do recenzji' })
    .getByRole('listitem')
    .filter({ hasText: title })
}

async function openFromQueue(page: Page, title: string) {
  await gotoHydrated(page, '/panel/reviews')
  await queued(page, title).getByRole('link', { name: title }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
}

test.describe('reviewer', () => {
  test.use({ storageState: storageStatePath('reviewer') })

  test('a reviewer approves an article and it leaves the queue', async ({ page }) => {
    const { title } = await createArticle('in_review')

    await openFromQueue(page, title)
    await page.getByRole('button', { name: 'Zatwierdź', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Zatwierdź i opublikuj' }).click()

    await expect(page.getByText('Opublikowano artykuł', { exact: true })).toBeVisible()
    await page.waitForURL('/panel/reviews')
    await expect(queued(page, title)).toHaveCount(0)
  })

  test('a reviewer rejects an article with a comment and the doctor sees it', async ({
    page,
    browser,
  }) => {
    const { id, title } = await createArticle('in_review')

    await openFromQueue(page, title)
    await page.getByRole('button', { name: 'Odrzuć', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Co lekarz ma poprawić?').fill(COMMENT)
    await dialog.getByRole('button', { name: 'Odrzuć artykuł' }).click()

    await expect(page.getByText('Artykuł wrócił do lekarza', { exact: true })).toBeVisible()
    await page.waitForURL('/panel/reviews')
    await expect(queued(page, title)).toHaveCount(0)

    const doctor = await browser.newContext({ storageState: storageStatePath('doctor') })
    const doctorPage = await doctor.newPage()
    await gotoHydrated(doctorPage, `/panel/articles/${id}`)
    await expect(doctorPage.getByText('Uwagi recenzenta')).toBeVisible()
    await expect(doctorPage.getByText(COMMENT)).toBeVisible()
    await doctor.close()
  })

  test('a rejection without a comment is blocked', async ({ page }) => {
    const { title } = await createArticle('in_review')

    await openFromQueue(page, title)
    await page.getByRole('button', { name: 'Odrzuć', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Odrzuć artykuł' }).click()

    await expect(dialog.getByText('Napisz, co lekarz ma poprawić')).toBeVisible()
    await dialog.getByRole('button', { name: 'Anuluj' }).click()
    await gotoHydrated(page, '/panel/reviews')
    await expect(queued(page, title)).toBeVisible()
  })

  test('a decided article shows up under the reviewed tab with the comment', async ({ page }) => {
    const { title } = await createArticle('in_review')

    await openFromQueue(page, title)
    await page.getByRole('button', { name: 'Odrzuć', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Co lekarz ma poprawić?').fill(COMMENT)
    await dialog.getByRole('button', { name: 'Odrzuć artykuł' }).click()
    await page.waitForURL('/panel/reviews')

    await page.getByRole('tab', { name: /Zrecenzowane/ }).click()
    await page.waitForURL('/panel/reviews?tab=reviewed')
    const entry = page
      .getByRole('list', { name: 'Zrecenzowane artykuły' })
      .getByRole('listitem')
      .filter({ hasText: title })
    await expect(entry.getByText('Odrzucono')).toBeVisible()
    await expect(entry.getByText(COMMENT)).toBeVisible()
  })

  test('an article sent back after a rejection is marked in the queue', async ({ page }) => {
    const { title: resubmitted } = await createArticle('resubmitted')
    const { title: fresh } = await createArticle('in_review')

    await gotoHydrated(page, '/panel/reviews')
    await expect(queued(page, resubmitted).getByText('Poprawiony po odrzuceniu')).toBeVisible()
    await expect(queued(page, fresh)).toBeVisible()
    await expect(queued(page, fresh).getByText('Poprawiony po odrzuceniu')).toHaveCount(0)
  })
})

test.describe('doctor', () => {
  test.use({ storageState: storageStatePath('doctor') })

  test('a doctor opening the review queue is sent to their articles', async ({ page }) => {
    await page.goto('/panel/reviews')

    await page.waitForURL('/panel/articles')
    await expect(page.getByRole('heading', { name: 'Recenzje' })).toBeHidden()
  })
})
