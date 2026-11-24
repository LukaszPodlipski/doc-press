import { expect, request, test, type APIResponse, type Page } from '@playwright/test'
import { DEMO_PASSWORD, demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import { PANEL_HOME } from '../../shared/utils/roles'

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
  await page.waitForURL(PANEL_HOME[demoAccounts[account].role])
  await expect(page.getByRole('button', { name: 'Wyloguj się' })).toBeVisible()
}

export const REVIEWER_COMMENT = 'Proszę dopisać, kiedy trzeba zgłosić się do lekarza.'

export function apiAs(account: DemoAccount) {
  return request.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: storageStatePath(account),
  })
}

export async function ok(response: Promise<APIResponse>) {
  const resolved = await response
  expect(resolved.ok(), await resolved.text()).toBe(true)
  return resolved
}

export async function createArticle(
  status: 'draft' | 'in_review' | 'rejected' | 'resubmitted' | 'published' = 'draft',
) {
  const title = `E2E ${crypto.randomUUID().slice(0, 8)} badanie kontrolne`
  const doctor = await apiAs('doctor')
  const { categories } = await (await ok(doctor.get('/api/panel/taxonomy'))).json()
  const created = await ok(
    doctor.post('/api/panel/articles', {
      data: {
        title,
        categoryId: categories[0].id,
        tagIds: [],
        content: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Treść testowa.' }] }],
        },
      },
    }),
  )
  const { id } = await created.json()

  if (status !== 'draft') await ok(doctor.post(`/api/panel/articles/${id}/submit`))
  if (status === 'rejected' || status === 'resubmitted') {
    const reviewer = await apiAs('reviewer')
    await ok(
      reviewer.post(`/api/panel/reviews/${id}/decision`, {
        data: { decision: 'rejected', comment: REVIEWER_COMMENT },
      }),
    )
    await reviewer.dispose()
  }
  if (status === 'resubmitted') await ok(doctor.post(`/api/panel/articles/${id}/submit`))
  if (status === 'published') {
    const reviewer = await apiAs('reviewer')
    await ok(reviewer.post(`/api/panel/reviews/${id}/decision`, { data: { decision: 'approved' } }))
    await reviewer.dispose()
  }
  await doctor.dispose()
  return { id: id as string, title }
}

declare global {
  interface Window {
    useNuxtApp?: () => { isHydrating?: boolean }
  }
}
