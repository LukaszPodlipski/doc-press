import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { apiAs, fillLoginForm, gotoHydrated, ok, storageStatePath } from './helpers'

const PASSWORD = 'Haslo-testowe-1'
const LOGGED_OUT = { cookies: [], origins: [] }

function unusedPwz() {
  for (;;) {
    const digits = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
    const check = pwzCheckDigit(digits)
    if (check !== 0 && check !== 10) return `${check}${digits}`
  }
}

async function createDoctor() {
  const admin = await apiAs('admin')
  const [specialization] = await (await ok(admin.get('/api/panel/admin/specializations'))).json()
  const lastName = `Profilowa${crypto.randomUUID().slice(0, 6)}`
  const email = `profil.${crypto.randomUUID().slice(0, 8)}@demo.local`
  const response = await ok(
    admin.post('/api/panel/admin/users', {
      data: {
        role: 'doctor',
        firstName: 'Helena',
        lastName,
        email,
        password: PASSWORD,
        title: 'lek.',
        pwzNumber: unusedPwz(),
        specializationIds: [specialization.id],
      },
    }),
  )
  const { id } = await response.json()
  const { doctor } = await (await ok(admin.get(`/api/panel/admin/users/${id}/profile`))).json()
  await admin.dispose()
  return { id, profileId: doctor.id as string, email, name: `Helena ${lastName}` }
}

function portrait() {
  return sharp({ create: { width: 900, height: 1200, channels: 3, background: '#5f8f88' } })
    .jpeg()
    .toBuffer()
}

test.describe('admin', () => {
  test.use({ storageState: storageStatePath('admin') })

  test('the admin edits a doctor profile from the account list', async ({ page }) => {
    const doctor = await createDoctor()

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(doctor.email)
    await page.getByRole('link', { name: new RegExp(doctor.name) }).click()
    await page.waitForURL(`/panel/admin/users/${doctor.id}`)
    await page.getByRole('textbox', { name: 'Tytuł' }).fill('dr n. med.')
    await page.getByRole('textbox', { name: 'Bio' }).fill('Prowadzi poradnię chorób tarczycy.')
    await page.getByRole('button', { name: 'Zapisz' }).click()

    await expect(page.getByText('Zapisano profil', { exact: true })).toBeVisible()
    await gotoHydrated(page, `/doctors/${doctor.profileId}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      new RegExp(`^dr\\sn\\.\\smed\\.\\s${doctor.name}$`),
    )
    await expect(page.getByText('Prowadzi poradnię chorób tarczycy.')).toBeVisible()
  })

  test('the admin renames a reviewer from the account list', async ({ page }) => {
    const admin = await apiAs('admin')
    const email = `recenzja.${crypto.randomUUID().slice(0, 8)}@demo.local`
    await ok(
      admin.post('/api/panel/admin/users', {
        data: { role: 'reviewer', firstName: 'Ewa', lastName: 'Sowa', email, password: PASSWORD },
      }),
    )
    await admin.dispose()

    await gotoHydrated(page, '/panel/admin/users')
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(email)
    await page.getByRole('link', { name: 'Ewa Sowa' }).click()
    await expect(page.getByRole('textbox', { name: 'Numer PWZ' })).toHaveCount(0)
    await page.getByRole('textbox', { name: 'Nazwisko' }).fill('Sowińska')
    await page.getByRole('button', { name: 'Zapisz' }).click()
    await expect(page.getByText('Zapisano profil', { exact: true })).toBeVisible()

    await page.getByRole('link', { name: 'Wróć do listy kont' }).click()
    await page.getByRole('textbox', { name: 'Szukaj po nazwisku lub e-mailu' }).fill(email)
    await expect(page.getByRole('link', { name: 'Ewa Sowińska' })).toBeVisible()
  })
})

test('a doctor adds a photo and a bio, and readers see them', async ({ browser }) => {
  const doctor = await createDoctor()
  const context = await browser.newContext({ storageState: LOGGED_OUT })
  const page = await context.newPage()
  await gotoHydrated(page, '/login')
  await fillLoginForm(page, doctor.email, PASSWORD)
  await page.waitForURL('/panel/articles')

  await page.getByRole('link', { name: 'Mój profil' }).click()
  await page.waitForURL('/panel/profile')
  await expect(page.getByText(/PWZ\s\d{7}/)).toBeVisible()
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Dodaj zdjęcie' }).click()
  await (
    await chooser
  ).setFiles({
    name: 'portret.jpg',
    mimeType: 'image/jpeg',
    buffer: await portrait(),
  })
  await expect(page.getByText('Zapisano zdjęcie', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Zmień zdjęcie' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Bio' }).fill('Przyjmuje dzieci i dorosłych.')
  await page.getByRole('button', { name: 'Zapisz' }).click()
  await expect(page.getByText('Zapisano profil', { exact: true })).toBeVisible()

  const reader = await browser.newContext({ storageState: LOGGED_OUT })
  const profile = await reader.newPage()
  await profile.goto(`/doctors/${doctor.profileId}`)
  await expect(profile.getByText('Przyjmuje dzieci i dorosłych.')).toBeVisible()
  const photo = profile.getByRole('img', { name: doctor.name })
  await expect(photo).toHaveAttribute('src', /^\/media\/avatars\/[\w-]+\.webp$/)
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(512)

  await page.getByRole('button', { name: 'Usuń zdjęcie' }).click()
  await expect(page.getByText('Usunięto zdjęcie', { exact: true })).toBeVisible()
  await reader.close()
  await context.close()
})

test('a reviewer changes their name and photo from the sidebar', async ({ browser }) => {
  const admin = await apiAs('admin')
  const email = `recenzja.${crypto.randomUUID().slice(0, 8)}@demo.local`
  await ok(
    admin.post('/api/panel/admin/users', {
      data: {
        role: 'reviewer',
        firstName: 'Tomasz',
        lastName: 'Wróbel',
        email,
        password: PASSWORD,
      },
    }),
  )
  await admin.dispose()
  const context = await browser.newContext({ storageState: LOGGED_OUT })
  const page = await context.newPage()
  await gotoHydrated(page, '/login')
  await fillLoginForm(page, email, PASSWORD)
  await page.waitForURL('/panel/reviews')

  await page.getByRole('link', { name: 'Mój profil: Tomasz Wróbel' }).click()
  await page.waitForURL('/panel/profile')
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Dodaj zdjęcie' }).click()
  await (
    await chooser
  ).setFiles({ name: 'portret.jpg', mimeType: 'image/jpeg', buffer: await portrait() })
  await expect(page.getByText('Zapisano zdjęcie', { exact: true })).toBeVisible()
  await page.getByRole('textbox', { name: 'Nazwisko' }).fill('Wróblewski')
  await page.getByRole('button', { name: 'Zapisz' }).click()

  const sidebarLink = page.getByRole('link', { name: 'Mój profil: Tomasz Wróblewski' })
  await expect(sidebarLink).toBeVisible()
  await expect(sidebarLink.getByRole('img')).toHaveAttribute(
    'src',
    /^\/media\/avatars\/[\w-]+\.webp$/,
  )
  await expect(page.getByRole('textbox', { name: 'Bio' })).toHaveCount(0)
  await context.close()
})
