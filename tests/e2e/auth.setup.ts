import { test as setup } from '@playwright/test'
import type { DemoAccount } from '../../shared/demo-accounts'
import { login, storageStatePath } from './helpers'

const accounts: DemoAccount[] = ['admin', 'doctor', 'otherDoctor', 'reviewer']

for (const account of accounts) {
  setup(`log in as ${account}`, async ({ page }) => {
    await login(page, account)
    await page.context().storageState({ path: storageStatePath(account) })
  })
}
