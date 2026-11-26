import { expect, test } from '@playwright/test'
import { apiAs, gotoHydrated, ok, storageStatePath } from './helpers'

const LOGGED_OUT = { cookies: [], origins: [] }

test.describe('admin', () => {
  test.use({ storageState: storageStatePath('admin') })

  test('the admin changes the home page title and readers see it', async ({ page, browser }) => {
    const admin = await apiAs('admin')
    const original = await (await ok(admin.get('/api/landing'))).json()
    const title = `Zdrowie od lekarzy ${crypto.randomUUID().slice(0, 6)}`
    const description = 'Każdy artykuł czyta recenzent, zanim się ukaże.'

    try {
      await gotoHydrated(page, '/panel/admin/landing')
      await page.getByRole('textbox', { name: 'Tytuł' }).fill(title)
      await page.getByRole('textbox', { name: 'Opis' }).fill(description)
      const preview = page.getByRole('region', { name: 'Podgląd' })
      await expect(preview).toContainText(title)
      await page.getByRole('button', { name: 'Zapisz' }).click()
      await expect(page.getByText('Zapisano stronę główną', { exact: true })).toBeVisible()

      const reader = await browser.newContext({ storageState: LOGGED_OUT })
      const home = await reader.newPage()
      await home.goto('/')
      await expect(home.getByRole('heading', { level: 1 })).toHaveText(title)
      await expect(home.getByText(description)).toBeVisible()
      await expect(home).toHaveTitle(`DocPress · ${title}`)
      await reader.close()
    } finally {
      await ok(admin.put('/api/panel/admin/landing', { data: original }))
      await admin.dispose()
    }
  })

  test('an empty title is not saved', async ({ page }) => {
    await gotoHydrated(page, '/panel/admin/landing')

    await page.getByRole('textbox', { name: 'Tytuł' }).fill('')
    await page.getByRole('button', { name: 'Zapisz' }).click()

    await expect(page.getByText('Podaj tytuł strony głównej')).toBeVisible()
    await expect(page.getByText('Zapisano stronę główną', { exact: true })).toBeHidden()
  })
})

for (const account of ['doctor', 'reviewer'] as const) {
  test.describe(account, () => {
    test.use({ storageState: storageStatePath(account) })

    test(`a ${account} opening the home page editor is sent to their panel`, async ({ page }) => {
      await page.goto('/panel/admin/landing')

      await page.waitForURL(account === 'doctor' ? '/panel/articles' : '/panel/reviews')
    })
  })
}
