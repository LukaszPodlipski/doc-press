import { expect, type Page } from '@playwright/test'
import { DEMO_PASSWORD, demoAccounts, type DemoAccount } from '../../shared/demo-accounts'

export const storageStatePath = (account: DemoAccount) => `tests/e2e/.auth/${account}.json`

export async function gotoHydrated(page: Page, path: string) {
  await page.goto(path)
  await page.waitForFunction(() => window.useNuxtApp?.().isHydrating === false)
}

export async function fillLoginForm(page: Page, email: string, password = DEMO_PASSWORD) {
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Hasło', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
}

export async function login(page: Page, account: DemoAccount) {
  await gotoHydrated(page, '/login')
  await fillLoginForm(page, demoAccounts[account].email)
  await page.waitForURL(demoAccounts[account].role === 'doctor' ? '/panel/articles' : '/panel')
  await expect(page.getByRole('button', { name: 'Wyloguj się' })).toBeVisible()
}

declare global {
  interface Window {
    useNuxtApp?: () => { isHydrating?: boolean }
  }
}
