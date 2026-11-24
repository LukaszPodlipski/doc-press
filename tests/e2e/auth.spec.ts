import { expect, test } from '@playwright/test'
import { demoAccounts } from '../../shared/demo-accounts'
import { fillLoginForm, gotoHydrated, login, storageStatePath } from './helpers'

test.describe('logged out', () => {
  const roles = [
    { account: 'admin', label: 'Administrator' },
    { account: 'doctor', label: 'Lekarz' },
    { account: 'reviewer', label: 'Recenzent' },
  ] as const

  for (const { account, label } of roles) {
    test(`FR9: ${account} logs in through the form and lands in the panel`, async ({ page }) => {
      await login(page, account)

      await expect(
        page.getByText(`${demoAccounts[account].firstName} ${demoAccounts[account].lastName}`, {
          exact: true,
        }),
      ).toBeVisible()
      await expect(page.getByText(label, { exact: true })).toBeVisible()
    })
  }

  test('NFR2: a wrong password shows an error and keeps the user on the login page', async ({
    page,
  }) => {
    await gotoHydrated(page, '/login')
    await fillLoginForm(page, demoAccounts.doctor.email, 'wrong-password')

    await expect(page.getByRole('alert')).toHaveText('Nieprawidłowy e-mail lub hasło.')
    await expect(page).toHaveURL('/login')
  })

  test('FR7: a deactivated account cannot log in', async ({ page }) => {
    await gotoHydrated(page, '/login')
    await fillLoginForm(page, demoAccounts.inactiveDoctor.email)

    await expect(page.getByRole('alert')).toContainText('To konto jest nieaktywne.')
    await expect(page).toHaveURL('/login')
  })

  test('NFR2: an empty form is stopped by validation before reaching the server', async ({
    page,
  }) => {
    await gotoHydrated(page, '/login')
    const loginRequest = page
      .waitForRequest('**/api/auth/login', { timeout: 1000 })
      .catch(() => null)

    await page.getByRole('button', { name: 'Zaloguj się' }).click()

    await expect(page.getByText('Podaj poprawny adres e-mail')).toBeVisible()
    await expect(page.getByText('Podaj hasło')).toBeVisible()
    expect(await loginRequest).toBeNull()
  })

  test('NFR2: the panel without a session redirects to login and back after logging in', async ({
    page,
  }) => {
    await page.goto('/panel')

    await page.waitForURL('/login?redirect=/panel')
    await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
    await fillLoginForm(page, demoAccounts.reviewer.email)

    await page.waitForURL('/panel/reviews')
    await expect(page.getByRole('heading', { name: 'Do recenzji' })).toBeVisible()
  })

  test('NFR2: the redirect target must be a panel path', async ({ page }) => {
    await gotoHydrated(page, '/login?redirect=https://example.com')
    await fillLoginForm(page, demoAccounts.doctor.email)

    await page.waitForURL('/panel/articles')
  })
})

test.describe('logged in', () => {
  test.use({ storageState: storageStatePath('doctor') })

  test('NFR2: a logged-in user opening the login page goes straight to the panel', async ({
    page,
  }) => {
    await page.goto('/login')

    await page.waitForURL('/panel/articles')
  })

  test('NFR2: logging out ends the session', async ({ page }) => {
    await gotoHydrated(page, '/panel')
    await page.getByRole('button', { name: 'Wyloguj się' }).click()
    await page.waitForURL('/login')

    await page.goto('/panel')
    await page.waitForURL('/login?redirect=/panel')
    const session = await page.request.get('/api/_auth/session')
    expect(await session.json()).not.toHaveProperty('user')
  })
})
