import { expect, test, type Page } from '@playwright/test'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { apiAs, fillLoginForm, gotoHydrated, ok, storageStatePath } from './helpers'

const PASSWORD = 'Haslo-testowe-1'
const LOGGED_OUT = { cookies: [], origins: [] }

function uniqueEmail(name: string) {
  return `${name}.${crypto.randomUUID().slice(0, 8)}@demo.local`
}

function unusedPwz() {
  for (;;) {
    const digits = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
    const check = pwzCheckDigit(digits)
    if (check !== 0 && check !== 10) return `${check}${digits}`
  }
}

async function createDoctorAccount() {
  const admin = await apiAs('admin')
  const [specialization] = await (await ok(admin.get('/api/panel/admin/specializations'))).json()
  const account = {
    role: 'doctor',
    firstName: 'Ewelina',
    lastName: `Testowa ${crypto.randomUUID().slice(0, 4)}`,
    email: uniqueEmail('ewelina'),
    password: PASSWORD,
    pwzNumber: unusedPwz(),
    specializationIds: [specialization.id],
  }
  await ok(admin.post('/api/panel/admin/users', { data: account }))
  await admin.dispose()
  return account
}

function accountRow(page: Page, email: string) {
  return page.getByRole('row').filter({ hasText: email })
}

test.describe('admin', () => {
  test.use({ storageState: storageStatePath('admin') })

  test('the admin creates a reviewer account that can log in', async ({ page, browser }) => {
    const email = uniqueEmail('recenzent')

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('link', { name: 'Nowe konto' }).click()
    await page.waitForURL('/panel/admin/users/new')
    await page.getByRole('radio', { name: 'Recenzent' }).click()
    await page.getByRole('textbox', { name: /^Imię/ }).fill('Roman')
    await page.getByRole('textbox', { name: /^Nazwisko/ }).fill('Recenzencki')
    await page.getByRole('textbox', { name: /^E-mail/ }).fill(email)
    await page.getByRole('textbox', { name: /^Hasło/ }).fill(PASSWORD)
    await page.getByRole('button', { name: 'Utwórz konto' }).click()

    await expect(page.getByText('Utworzono konto', { exact: true })).toBeVisible()
    await page.waitForURL('/panel/admin/users')
    await expect(accountRow(page, email)).toContainText('Recenzent')

    const reviewer = await browser.newContext({ storageState: LOGGED_OUT })
    const reviewerPage = await reviewer.newPage()
    await gotoHydrated(reviewerPage, '/login')
    await fillLoginForm(reviewerPage, email, PASSWORD)
    await reviewerPage.waitForURL('/panel/reviews')
    await reviewer.close()
  })

  test('the admin creates a doctor account with a PWZ number and specialization', async ({
    page,
  }) => {
    const email = uniqueEmail('lekarz')
    const pwz = unusedPwz()

    await gotoHydrated(page, '/panel/admin/users/new')
    await page.getByRole('textbox', { name: /^Imię/ }).fill('Lena')
    await page.getByRole('textbox', { name: /^Nazwisko/ }).fill('Lekarska')
    await page.getByRole('textbox', { name: /^E-mail/ }).fill(email)
    await page.getByRole('button', { name: 'Wygeneruj' }).click()
    await page.getByRole('textbox', { name: /^Tytuł/ }).fill('lek.')
    await page.getByRole('textbox', { name: /^Numer PWZ/ }).fill(pwz)
    await page.getByRole('button', { name: /^Specjalizacje/ }).click()
    await page.getByRole('option', { name: 'kardiologia' }).click()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Utwórz konto' }).click()

    await page.waitForURL('/panel/admin/users')
    const row = accountRow(page, email)
    await expect(row).toContainText('lek. Lena Lekarska')
    await expect(row).toContainText(`PWZ ${pwz}`)
    await expect(row).toContainText('kardiologia')
  })

  test('a form with an invalid PWZ number or a taken email is not sent', async ({ page }) => {
    await gotoHydrated(page, '/panel/admin/users/new')
    await page.getByRole('textbox', { name: /^Imię/ }).fill('Lena')
    await page.getByRole('textbox', { name: /^Nazwisko/ }).fill('Lekarska')
    await page.getByRole('textbox', { name: /^E-mail/ }).fill('lekarz@demo.local')
    await page.getByRole('textbox', { name: /^Hasło/ }).fill(PASSWORD)
    await page.getByRole('button', { name: /^Specjalizacje/ }).click()
    await page.getByRole('option').first().click()
    await page.keyboard.press('Escape')
    await page.getByRole('textbox', { name: /^Numer PWZ/ }).fill('1234567')
    await page.getByRole('button', { name: 'Utwórz konto' }).click()

    await expect(page.getByText('Numer PWZ ma 7 cyfr i poprawną cyfrę kontrolną')).toBeVisible()

    await page.getByRole('textbox', { name: /^Numer PWZ/ }).fill(unusedPwz())
    await page.getByRole('button', { name: 'Utwórz konto' }).click()

    await expect(page.getByText('To konto już istnieje. Podaj inny adres e-mail.')).toBeVisible()
    await expect(page).toHaveURL('/panel/admin/users/new')
  })

  test('a deactivated doctor can no longer log in', async ({ page, browser }) => {
    const doctor = await createDoctorAccount()

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(doctor.email)
    await accountRow(page, doctor.email)
      .getByRole('button', { name: /^Akcje konta/ })
      .click()
    await page.getByRole('menuitem', { name: 'Dezaktywuj' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Dezaktywuj konto' }).click()

    await expect(page.getByText('Dezaktywowano konto', { exact: true })).toBeVisible()
    await expect(accountRow(page, doctor.email)).toContainText('Nieaktywne')

    const context = await browser.newContext({ storageState: LOGGED_OUT })
    const doctorPage = await context.newPage()
    await gotoHydrated(doctorPage, '/login')
    await fillLoginForm(doctorPage, doctor.email, PASSWORD)
    await expect(doctorPage.getByRole('alert')).toContainText('To konto jest nieaktywne.')
    await context.close()
  })

  test('a deleted doctor disappears from the list and can no longer log in', async ({
    page,
    browser,
  }) => {
    const doctor = await createDoctorAccount()

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(doctor.email)
    await accountRow(page, doctor.email)
      .getByRole('button', { name: /^Akcje konta/ })
      .click()
    await page.getByRole('menuitem', { name: 'Usuń' }).click()
    await expect(page.getByRole('dialog')).toContainText('wszystkie artykuły tego lekarza')
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń konto' }).click()

    await expect(page.getByText('Usunięto konto', { exact: true })).toBeVisible()
    await expect(accountRow(page, doctor.email)).toHaveCount(0)

    const context = await browser.newContext({ storageState: LOGGED_OUT })
    const doctorPage = await context.newPage()
    await gotoHydrated(doctorPage, '/login')
    await fillLoginForm(doctorPage, doctor.email, PASSWORD)
    await expect(doctorPage.getByRole('alert')).toBeVisible()
    await expect(doctorPage).toHaveURL('/login')
    await context.close()
  })

  test('the admin deactivates and activates an account from its page', async ({ page }) => {
    const doctor = await createDoctorAccount()

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(doctor.email)
    await accountRow(page, doctor.email).getByRole('link').click()
    const details = page.locator('form').filter({ hasText: 'Profil lekarza' })
    await expect(details.getByText('Aktywny', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Dezaktywuj' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Dezaktywuj konto' }).click()
    await expect(details.getByText('Nieaktywny', { exact: true })).toBeVisible()

    await page.getByRole('button', { name: 'Aktywuj' }).click()
    await expect(details.getByText('Aktywny', { exact: true })).toBeVisible()
  })

  test('the admin deletes an account from its page', async ({ page }) => {
    const doctor = await createDoctorAccount()

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(doctor.email)
    await accountRow(page, doctor.email).getByRole('link').click()
    await page.getByRole('button', { name: 'Usuń', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText('wszystkie artykuły tego lekarza')
    await page.getByRole('dialog').getByRole('button', { name: 'Usuń konto' }).click()

    await page.waitForURL('/panel/admin/users')
    await expect(page.getByText('Usunięto konto', { exact: true })).toBeVisible()
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(doctor.email)
    await expect(accountRow(page, doctor.email)).toHaveCount(0)
  })

  test('the admin cannot deactivate their own account', async ({ page }) => {
    await gotoHydrated(page, '/panel/admin/users')
    await page
      .getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' })
      .fill('admin@demo.local')

    const own = accountRow(page, 'admin@demo.local')
    await expect(own).toContainText('Twoje konto')
    await expect(own.getByRole('button')).toHaveCount(0)
  })
})

for (const account of ['doctor', 'reviewer'] as const) {
  test.describe(account, () => {
    test.use({ storageState: storageStatePath(account) })

    test(`a ${account} opening the account list is sent to their own panel`, async ({ page }) => {
      await page.goto('/panel/admin/users')

      await page.waitForURL(account === 'doctor' ? '/panel/articles' : '/panel/reviews')
      await expect(page.getByRole('heading', { name: 'Konta' })).toBeHidden()
    })
  })
}
