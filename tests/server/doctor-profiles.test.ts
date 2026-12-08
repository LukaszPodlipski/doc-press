import { fileURLToPath } from 'node:url'
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { fetch, setup } from '@nuxt/test-utils/e2e'
import { inArray } from 'drizzle-orm'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { demoAccounts, type DemoAccount } from '../../shared/demo-accounts'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { connectDb, login, request, schema } from './helpers'

await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
})

const { db, close } = connectDb()

const cookies = {} as Record<DemoAccount, string>
const createdUsers: string[] = []
let specializationIds: string[]

beforeAll(async () => {
  for (const account of ['admin', 'doctor', 'reviewer'] as const) {
    cookies[account] = await login(demoAccounts[account].email)
  }
  specializationIds = (
    await db.query.doctorSpecializations.findMany({ columns: { id: true }, limit: 3 })
  ).map(({ id }) => id)
})

afterAll(async () => {
  if (createdUsers.length) {
    await db
      .delete(schema.doctorProfiles)
      .where(inArray(schema.doctorProfiles.userId, createdUsers))
    await db.delete(schema.users).where(inArray(schema.users.id, createdUsers))
  }
  await close()
})

type Profile = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  avatarUrl: string | null
  doctor: {
    id: string
    title: string | null
    pwzNumber: string
    bio: string | null
    specializations: { id: string; name: string }[]
  } | null
}

function randomPwz() {
  for (;;) {
    const digits = String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
    const check = pwzCheckDigit(digits)
    if (check !== 0 && check !== 10) return `${check}${digits}`
  }
}

async function createDoctor() {
  const email = `profil.${crypto.randomUUID().slice(0, 8)}@demo.local`
  const response = await request(cookies.admin, 'POST', '/api/panel/admin/users', {
    role: 'doctor',
    email,
    password: 'Bezpieczne1!',
    firstName: 'Zofia',
    lastName: 'Kalinowska',
    title: 'lek.',
    pwzNumber: randomPwz(),
    bio: 'Internistka.',
    specializationIds: [specializationIds[0]],
  })
  expect(response.status, await response.clone().text()).toBe(201)
  const user: { id: string } = await response.json()
  createdUsers.push(user.id)
  return { id: user.id, email, cookie: await login(email, 'Bezpieczne1!') }
}

async function createReviewer() {
  const email = `recenzja.${crypto.randomUUID().slice(0, 8)}@demo.local`
  const response = await request(cookies.admin, 'POST', '/api/panel/admin/users', {
    role: 'reviewer',
    email,
    password: 'Bezpieczne1!',
    firstName: 'Tomasz',
    lastName: 'Wróbel',
  })
  expect(response.status, await response.clone().text()).toBe(201)
  const user: { id: string } = await response.json()
  createdUsers.push(user.id)
  return { id: user.id, email, cookie: await login(email, 'Bezpieczne1!') }
}

async function readProfile(cookie: string, path: string): Promise<Profile> {
  const response = await request(cookie, 'GET', path)
  expect(response.status).toBe(200)
  return response.json()
}

function readOwnProfile(cookie: string) {
  return readProfile(cookie, '/api/panel/profile')
}

async function readSessionUser(cookie: string) {
  const session = await (await request(cookie, 'GET', '/api/_auth/session')).json()
  return session.user
}

function profileInput({ firstName, lastName, doctor }: Profile) {
  return {
    firstName,
    lastName,
    title: doctor!.title,
    pwzNumber: doctor!.pwzNumber,
    bio: doctor!.bio,
    specializationIds: doctor!.specializations.map(({ id }) => id),
  }
}

function upload(cookie: string | null, path: string, file: Buffer, name = 'zdjecie.jpg') {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(file)]), name)
  return fetch(path, { method: 'PUT', headers: cookie ? { cookie } : {}, body: form })
}

function photo(width = 1200, height = 800) {
  return sharp({ create: { width, height, channels: 3, background: '#6a9c96' } })
    .jpeg()
    .withExif({ IFD0: { Copyright: 'Jan Kowalski', Artist: 'Telefon' } })
    .toBuffer()
}

describe('admin edits a doctor profile', () => {
  it('the admin changes the name, title, PWZ, bio and specializations', async () => {
    const doctor = await createDoctor()
    const path = `/api/panel/admin/users/${doctor.id}/profile`
    const before = await readProfile(cookies.admin, path)
    const input = {
      firstName: 'Zofia',
      lastName: 'Kalinowska-Nowak',
      title: 'dr n. med.',
      pwzNumber: randomPwz(),
      bio: 'Kardiolog, prowadzi poradnię nadciśnienia.',
      specializationIds: specializationIds.slice(1, 3),
    }

    const response = await request(cookies.admin, 'PUT', path, input)

    expect(response.status).toBe(200)
    const saved: Profile = await response.json()
    const { firstName, lastName, specializationIds: chosen, ...fields } = input
    expect(saved).toMatchObject({ firstName, lastName, doctor: fields })
    expect(saved.doctor!.specializations.map(({ id }) => id).sort()).toEqual(chosen.sort())
    const publicProfile = await (
      await request(null, 'GET', `/api/doctors/${before.doctor!.id}`)
    ).json()
    expect(publicProfile).toMatchObject({
      name: 'Zofia Kalinowska-Nowak',
      title: 'dr n. med.',
      pwz: input.pwzNumber,
      bio: input.bio,
    })
  })

  it('a PWZ number of another doctor is refused, the own one is kept', async () => {
    const [doctor, other] = await Promise.all([createDoctor(), createDoctor()])
    const path = `/api/panel/admin/users/${doctor.id}/profile`
    const profile = await readProfile(cookies.admin, path)
    const otherProfile = await readProfile(
      cookies.admin,
      `/api/panel/admin/users/${other.id}/profile`,
    )

    const taken = await request(cookies.admin, 'PUT', path, {
      ...profileInput(profile),
      pwzNumber: otherProfile.doctor!.pwzNumber,
    })
    const unchanged = await request(cookies.admin, 'PUT', path, profileInput(profile))

    expect(taken.status).toBe(409)
    expect((await taken.json()).data).toEqual({ field: 'pwzNumber' })
    expect(unchanged.status).toBe(200)
  })

  it.each([
    ['a PWZ number with a wrong check digit', { pwzNumber: '1234567' }, 'pwzNumber'],
    ['no specialization', { specializationIds: [] }, 'specializationIds'],
    ['an empty last name', { lastName: '' }, 'lastName'],
  ])('a profile with %s is refused', async (_, override, field) => {
    const doctor = await createDoctor()
    const path = `/api/panel/admin/users/${doctor.id}/profile`
    const profile = await readProfile(cookies.admin, path)

    const response = await request(cookies.admin, 'PUT', path, {
      ...profileInput(profile),
      ...override,
    })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0])).toEqual([field])
  })

  it('an unknown account gives 404', async () => {
    for (const id of [crypto.randomUUID(), 'not-a-uuid']) {
      const response = await request(cookies.admin, 'GET', `/api/panel/admin/users/${id}/profile`)
      expect(response.status, id).toBe(404)
    }
  })
})

describe('admin edits another account', () => {
  it('the admin renames a reviewer, who has no doctor fields', async () => {
    const reviewer = await createReviewer()
    const path = `/api/panel/admin/users/${reviewer.id}/profile`

    const response = await request(cookies.admin, 'PUT', path, {
      firstName: 'Tomasz',
      lastName: 'Wróblewski',
      pwzNumber: randomPwz(),
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      id: reviewer.id,
      firstName: 'Tomasz',
      lastName: 'Wróblewski',
      email: reviewer.email,
      role: 'reviewer',
      avatarUrl: null,
      isActive: true,
      doctor: null,
    })
    expect(await readSessionUser(reviewer.cookie)).toMatchObject({ lastName: 'Wróblewski' })
  })

  it('a doctor profile still needs its doctor fields', async () => {
    const doctor = await createDoctor()

    const response = await request(
      cookies.admin,
      'PUT',
      `/api/panel/admin/users/${doctor.id}/profile`,
      { firstName: 'Zofia', lastName: 'Kalinowska' },
    )

    expect(response.status).toBe(422)
  })

  it('the admin sets and removes a reviewer photo', async () => {
    const reviewer = await createReviewer()
    const path = `/api/panel/admin/users/${reviewer.id}/avatar`

    const { avatarUrl } = await (await upload(cookies.admin, path, await photo())).json()
    expect((await readOwnProfile(reviewer.cookie)).avatarUrl).toBe(avatarUrl)

    await request(cookies.admin, 'DELETE', path)
    expect((await readOwnProfile(reviewer.cookie)).avatarUrl).toBeNull()
  })
})

describe('own profile', () => {
  it('a doctor changes their name and bio and readers see them', async () => {
    const doctor = await createDoctor()

    const response = await request(doctor.cookie, 'PUT', '/api/panel/profile', {
      firstName: 'Zofia',
      lastName: '  Kalinowska-Nowak ',
      bio: '  Przyjmuje dorosłych i młodzież.  ',
    })

    expect(response.status).toBe(200)
    const profile: Profile = await response.json()
    expect(profile).toMatchObject({
      lastName: 'Kalinowska-Nowak',
      doctor: { bio: 'Przyjmuje dorosłych i młodzież.' },
    })
    const publicProfile = await (
      await request(null, 'GET', `/api/doctors/${profile.doctor!.id}`)
    ).json()
    expect(publicProfile).toMatchObject({
      name: 'Zofia Kalinowska-Nowak',
      bio: 'Przyjmuje dorosłych i młodzież.',
    })
    expect(await readSessionUser(doctor.cookie)).toMatchObject({ lastName: 'Kalinowska-Nowak' })
  })

  it('a doctor cannot change their title, PWZ number or specializations', async () => {
    const doctor = await createDoctor()
    const before = await readOwnProfile(doctor.cookie)

    await request(doctor.cookie, 'PUT', '/api/panel/profile', {
      firstName: before.firstName,
      lastName: before.lastName,
      bio: 'Nowe bio.',
      title: 'prof. dr hab. n. med.',
      pwzNumber: randomPwz(),
      specializationIds: specializationIds.slice(1),
    })

    const after = await readOwnProfile(doctor.cookie)
    expect(after.doctor).toEqual({ ...before.doctor, bio: 'Nowe bio.' })
  })

  it('a reviewer changes their name and has no doctor profile', async () => {
    const reviewer = await createReviewer()

    const response = await request(reviewer.cookie, 'PUT', '/api/panel/profile', {
      firstName: 'Tomasz',
      lastName: 'Wróblewski',
      bio: 'Recenzent nie ma bio.',
    })

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      id: reviewer.id,
      firstName: 'Tomasz',
      lastName: 'Wróblewski',
      email: reviewer.email,
      role: 'reviewer',
      avatarUrl: null,
      isActive: true,
      doctor: null,
    })
    expect(await readSessionUser(reviewer.cookie)).toMatchObject({ lastName: 'Wróblewski' })
  })

  it.each([
    ['an empty first name', { firstName: ' ' }, 'firstName'],
    ['a one-letter last name', { lastName: 'W' }, 'lastName'],
  ])('a name change with %s is refused', async (_, override, field) => {
    const reviewer = await createReviewer()

    const response = await request(reviewer.cookie, 'PUT', '/api/panel/profile', {
      firstName: 'Tomasz',
      lastName: 'Wróbel',
      ...override,
    })

    expect(response.status).toBe(422)
    const { data } = await response.json()
    expect(data.issues.map((issue: { path: string[] }) => issue.path[0])).toEqual([field])
    expect(await readOwnProfile(reviewer.cookie)).toMatchObject({ lastName: 'Wróbel' })
  })

  it('a doctor cannot use the admin endpoints to edit another profile', async () => {
    const other = await createDoctor()
    const path = `/api/panel/admin/users/${other.id}`

    expect((await request(cookies.doctor, 'GET', `${path}/profile`)).status).toBe(403)
    expect((await request(cookies.doctor, 'PUT', `${path}/profile`, {})).status).toBe(403)
    expect((await upload(cookies.doctor, `${path}/avatar`, await photo())).status).toBe(403)
    expect((await request(cookies.doctor, 'DELETE', `${path}/avatar`)).status).toBe(403)
  })
})

describe('profile photo', () => {
  it('an uploaded photo becomes a 512 px square WebP without metadata', async () => {
    const doctor = await createDoctor()

    const response = await upload(doctor.cookie, '/api/panel/profile/avatar', await photo())

    expect(response.status, await response.clone().text()).toBe(200)
    const { avatarUrl } = await response.json()
    expect(avatarUrl).toMatch(/^\/media\/avatars\/[\w-]+\.webp$/)
    const file = await fetch(avatarUrl)
    expect(file.headers.get('content-type')).toBe('image/webp')
    const metadata = await sharp(Buffer.from(await file.arrayBuffer())).metadata()
    expect(metadata).toMatchObject({ format: 'webp', width: 512, height: 512 })
    expect(metadata.exif).toBeUndefined()
    const profile = await readOwnProfile(doctor.cookie)
    const publicProfile = await (
      await request(null, 'GET', `/api/doctors/${profile.doctor!.id}`)
    ).json()
    expect(publicProfile.photoUrl).toBe(avatarUrl)
    expect(await readSessionUser(doctor.cookie)).toMatchObject({ avatarUrl })

    await request(doctor.cookie, 'DELETE', '/api/panel/profile/avatar')
  })

  it('a reviewer adds and removes their own photo', async () => {
    const reviewer = await createReviewer()

    const response = await upload(reviewer.cookie, '/api/panel/profile/avatar', await photo())

    expect(response.status).toBe(200)
    const { avatarUrl } = await response.json()
    expect((await readOwnProfile(reviewer.cookie)).avatarUrl).toBe(avatarUrl)
    expect(await readSessionUser(reviewer.cookie)).toMatchObject({ avatarUrl })

    const removed = await request(reviewer.cookie, 'DELETE', '/api/panel/profile/avatar')

    expect(removed.status).toBe(200)
    expect((await fetch(avatarUrl)).status).toBe(404)
    expect((await readOwnProfile(reviewer.cookie)).avatarUrl).toBeNull()
  })

  it('a new photo replaces the old file and removing it brings back the initials', async () => {
    const doctor = await createDoctor()
    const path = `/api/panel/admin/users/${doctor.id}/avatar`
    const first = (await (await upload(cookies.admin, path, await photo())).json()).avatarUrl
    const second = (await (await upload(cookies.admin, path, await photo(600, 900))).json())
      .avatarUrl

    expect(second).not.toBe(first)
    expect((await fetch(first)).status).toBe(404)

    const removed = await request(cookies.admin, 'DELETE', path)

    expect(removed.status).toBe(200)
    expect((await fetch(second)).status).toBe(404)
    const profile = await readProfile(cookies.admin, `/api/panel/admin/users/${doctor.id}/profile`)
    expect(profile.avatarUrl).toBeNull()
    const publicProfile = await (
      await request(null, 'GET', `/api/doctors/${profile.doctor!.id}`)
    ).json()
    expect(publicProfile.photoUrl).toBeUndefined()
  })

  it.each([
    ['a text file', () => Buffer.from('to nie jest zdjęcie'), 'notatka.jpg'],
    [
      'an SVG image',
      () => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'),
      'logo.svg',
    ],
    [
      'a GIF image',
      () =>
        sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } })
          .gif()
          .toBuffer(),
      'animacja.gif',
    ],
  ])('%s is refused', async (_, file, name) => {
    const doctor = await createDoctor()

    const response = await upload(doctor.cookie, '/api/panel/profile/avatar', await file(), name)

    expect(response.status).toBe(422)
    expect((await readOwnProfile(doctor.cookie)).avatarUrl).toBeNull()
  })

  it('a file over 5 MB is refused', async () => {
    const doctor = await createDoctor()

    const response = await upload(
      doctor.cookie,
      '/api/panel/profile/avatar',
      Buffer.alloc(5 * 1024 * 1024 + 1),
    )

    expect(response.status).toBe(413)
  })

  it('a chunked upload over 5 MB is rejected without a content-length', async () => {
    const doctor = await createDoctor()
    const form = new FormData()
    form.append('file', new Blob([new Uint8Array(6 * 1024 * 1024)]), 'duze.jpg')
    const source = new Request('http://localhost/', { method: 'POST', body: form })

    // the server answers 413 and closes the connection, so a streaming client may see EPIPE first
    const status = await fetch('/api/panel/profile/avatar', {
      method: 'PUT',
      headers: { cookie: doctor.cookie, 'content-type': source.headers.get('content-type')! },
      body: source.body,
      duplex: 'half',
    } as RequestInit).then(
      (response) => response.status,
      () => 'connection closed',
    )

    expect([413, 'connection closed']).toContain(status)
    expect((await readOwnProfile(doctor.cookie)).avatarUrl).toBeNull()
  })

  it('a request without a file is refused', async () => {
    const doctor = await createDoctor()

    const response = await fetch('/api/panel/profile/avatar', {
      method: 'PUT',
      headers: { cookie: doctor.cookie },
      body: new FormData(),
    })

    expect(response.status).toBe(422)
  })
})

describe('media route', () => {
  it('serves avatars only, not other keys of the bucket', async () => {
    const { NUXT_S3_ENDPOINT, NUXT_S3_ACCESS_KEY_ID, NUXT_S3_SECRET_ACCESS_KEY, NUXT_S3_BUCKET } =
      process.env
    const s3 = new S3Client({
      endpoint: NUXT_S3_ENDPOINT,
      region: 'us-east-1',
      credentials: {
        accessKeyId: NUXT_S3_ACCESS_KEY_ID!,
        secretAccessKey: NUXT_S3_SECRET_ACCESS_KEY!,
      },
      forcePathStyle: true,
    })
    const Key = `private/${crypto.randomUUID()}.txt`
    await s3.send(new PutObjectCommand({ Bucket: NUXT_S3_BUCKET, Key, Body: 'tajne' }))

    try {
      expect((await fetch(`/media/${Key}`)).status).toBe(404)
    } finally {
      await s3.send(new DeleteObjectCommand({ Bucket: NUXT_S3_BUCKET, Key }))
      s3.destroy()
    }
  })
})

describe('access', () => {
  it('a reviewer cannot use the admin endpoints to edit another profile', async () => {
    const other = await createDoctor()
    const path = `/api/panel/admin/users/${other.id}`

    expect((await request(cookies.reviewer, 'GET', `${path}/profile`)).status).toBe(403)
    expect((await request(cookies.reviewer, 'PUT', `${path}/profile`, {})).status).toBe(403)
    expect((await upload(cookies.reviewer, `${path}/avatar`, await photo())).status).toBe(403)
    expect((await request(cookies.reviewer, 'DELETE', `${path}/avatar`)).status).toBe(403)
  })

  it('role and activity cannot be changed through the own profile', async () => {
    const reviewer = await createReviewer()

    await request(reviewer.cookie, 'PUT', '/api/panel/profile', {
      firstName: 'Tomasz',
      lastName: 'Wróbel',
      role: 'admin',
      isActive: false,
    })

    expect(await readOwnProfile(reviewer.cookie)).toMatchObject({ role: 'reviewer' })
    expect((await request(reviewer.cookie, 'GET', '/api/panel/reviews')).status).toBe(200)
    expect((await request(reviewer.cookie, 'GET', '/api/panel/admin/users')).status).toBe(403)
  })

  it('the admin endpoints edit an existing user only', async () => {
    const path = `/api/panel/admin/users/${crypto.randomUUID()}/avatar`

    expect((await upload(cookies.admin, path, await photo())).status).toBe(404)
    expect((await request(cookies.admin, 'DELETE', path)).status).toBe(404)
  })

  it('without a session the profile endpoints answer 401', async () => {
    const id = crypto.randomUUID()

    expect((await request(null, 'GET', '/api/panel/profile')).status).toBe(401)
    expect((await request(null, 'PUT', '/api/panel/profile', { bio: 'x' })).status).toBe(401)
    expect((await upload(null, '/api/panel/profile/avatar', await photo())).status).toBe(401)
    expect((await request(null, 'DELETE', '/api/panel/profile/avatar')).status).toBe(401)
    expect((await request(null, 'PUT', `/api/panel/admin/users/${id}/profile`, {})).status).toBe(
      401,
    )
    expect((await upload(null, `/api/panel/admin/users/${id}/avatar`, await photo())).status).toBe(
      401,
    )
  })
})
