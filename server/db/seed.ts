import { readFile } from 'node:fs/promises'
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { fakerPL as faker } from '@faker-js/faker'
import type { JSONContent } from '@tiptap/vue-3'
import { getTableName, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { DEMO_PASSWORD, demoAccounts } from '../../shared/demo-accounts'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { slugify } from '../../shared/utils/slugify'
import * as schema from './schema'
import { categories, landing, rejectionComments, specializations, tags } from './seed-content'

type Role = (typeof schema.role.enumValues)[number]
type Status = (typeof schema.articleStatus.enumValues)[number]

interface SeedArticle {
  status: Status
  /** rejected once before, revised and resubmitted */
  resubmitted?: boolean
}

interface SeedDoctor {
  email: string
  firstName: string
  lastName: string
  sex: Sex
  title: string
  specializations: string[]
  isActive?: boolean
  /** never gets articles, for the "doctor without published articles" case */
  noArticles?: boolean
}

const DAY = 24 * 60 * 60 * 1000
const NOW = new Date('2026-10-20T08:00:00Z').getTime()
const DOCTOR_COUNT = 30
const REVIEWER_COUNT = 5
// published / in_review / draft / rejected, out of 100 articles
const STATUS_COUNTS: Record<Status, number> = {
  published: 60,
  in_review: 15,
  draft: 15,
  rejected: 10,
}
const TITLES = ['lek.', 'dr n. med.', 'dr hab. n. med.', 'prof. dr hab. n. med.']
// "Notionists" by Zoish (CC0), downloaded once from the DiceBear API
const AVATARS_PER_SEX = 15
const AVATAR_DIR = new URL('./seed-avatars/', import.meta.url)

if (process.env.NODE_ENV === 'production') {
  console.error('[seed] refusing to run with NODE_ENV=production')
  process.exit(1)
}

try {
  process.loadEnvFile()
} catch {
  // no .env file: rely on the environment
}

const databaseUrl = process.env.NUXT_DATABASE_URL
if (!databaseUrl) {
  console.error('[seed] NUXT_DATABASE_URL is not set')
  process.exit(1)
}

const reset = process.argv.includes('--reset')
const ifEmpty = process.argv.includes('--if-empty')
const client = postgres(databaseUrl, { max: 1, onnotice: () => {} })
const db = drizzle(client, { schema, casing: 'snake_case' })

faker.seed(2026)

const ids = () => faker.string.uuid()
const daysBefore = (time: number, days: number) => new Date(time - days * DAY)
const daysAfter = (date: Date, days: number) => new Date(date.getTime() + days * DAY)

const usedPwz = new Set<string>()
function pwzNumber() {
  for (;;) {
    const digits = faker.string.numeric(6)
    const check = pwzCheckDigit(digits)
    const pwz = `${check}${digits}`
    if (check === 0 || check === 10 || usedPwz.has(pwz)) continue
    usedPwz.add(pwz)
    return pwz
  }
}

const usedEmails = new Set<string>()

function person() {
  const sex = faker.helpers.arrayElement(['female', 'male'] as const)
  const firstName = faker.person.firstName(sex)
  // fakerPL returns masculine surnames for women too: Sobolewski -> Sobolewska
  const lastName =
    sex === 'female'
      ? faker.person.lastName(sex).replace(/(sk|ck|dzk)i$/, '$1a')
      : faker.person.lastName(sex)

  let email = `${slugify(firstName)}.${slugify(lastName)}@demo.local`
  for (let n = 2; usedEmails.has(email); n++) {
    email = `${slugify(firstName)}.${slugify(lastName)}${n}@demo.local`
  }
  usedEmails.add(email)
  return { email, firstName, lastName, sex }
}

function generatedDoctors(count: number): SeedDoctor[] {
  return Array.from({ length: count }, (_, index) => {
    const specialization = specializations[index % specializations.length]!
    const second = faker.datatype.boolean(0.4)
      ? faker.helpers.arrayElement(specializations.filter((name) => name !== specialization))
      : undefined
    return {
      ...person(),
      title: faker.helpers.arrayElement(TITLES),
      specializations: second ? [specialization, second] : [specialization],
    }
  })
}

type Sex = 'female' | 'male'

function avatarFiles(people: { email: string; sex: Sex }[]) {
  const count = { female: 0, male: 0 }
  return new Map(
    people.map(({ email, sex }) => {
      const number = (count[sex]++ % AVATARS_PER_SEX) + 1
      return [email, `${sex}-${String(number).padStart(2, '0')}.webp`]
    }),
  )
}

async function uploadAvatars(files: string[]) {
  const { NUXT_S3_ENDPOINT, NUXT_S3_REGION, NUXT_S3_ACCESS_KEY_ID, NUXT_S3_SECRET_ACCESS_KEY } =
    process.env
  const bucket = process.env.NUXT_S3_BUCKET
  if (!NUXT_S3_ENDPOINT || !bucket) {
    console.warn('[seed] NUXT_S3_* is not set, doctors get no photos')
    return false
  }

  const s3 = new S3Client({
    endpoint: NUXT_S3_ENDPOINT,
    region: NUXT_S3_REGION ?? 'us-east-1',
    credentials: {
      accessKeyId: NUXT_S3_ACCESS_KEY_ID ?? '',
      secretAccessKey: NUXT_S3_SECRET_ACCESS_KEY ?? '',
    },
    forcePathStyle: true,
  })
  try {
    await s3
      .send(new HeadBucketCommand({ Bucket: bucket }))
      .catch(() => s3.send(new CreateBucketCommand({ Bucket: bucket })))
    await Promise.all(
      files.map(async (file) =>
        s3.send(
          new PutObjectCommand({
            Bucket: bucket,
            Key: `avatars/demo-${file}`,
            Body: await readFile(new URL(file, AVATAR_DIR)),
            ContentType: 'image/webp',
          }),
        ),
      ),
    )
    return true
  } catch (error) {
    console.warn('[seed] could not upload photos, doctors get none:', (error as Error).message)
    return false
  } finally {
    s3.destroy()
  }
}

function paragraph(text: string): JSONContent {
  return { type: 'paragraph', content: [{ type: 'text', text }] }
}

function heading(text: string): JSONContent {
  return { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] }
}

function sentenceCase(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function articleContent(): JSONContent {
  const sections = faker.number.int({ min: 2, max: 3 })
  return {
    type: 'doc',
    content: [
      paragraph(faker.lorem.paragraph(3)),
      ...Array.from({ length: sections }, () => [
        heading(sentenceCase(faker.lorem.words({ min: 2, max: 4 }))),
        paragraph(faker.lorem.paragraph(5)),
        paragraph(faker.lorem.paragraph(4)),
      ]).flat(),
      heading(sentenceCase(faker.lorem.words(3))),
      {
        type: 'bulletList',
        content: Array.from({ length: faker.number.int({ min: 3, max: 5 }) }, () => ({
          type: 'listItem',
          content: [paragraph(faker.lorem.sentence())],
        })),
      },
      paragraph(faker.lorem.paragraph(2)),
    ],
  }
}

interface Timeline {
  createdAt: Date
  updatedAt: Date
  publishedAt: Date | null
  reviews: { decision: 'approved' | 'rejected'; createdAt: Date }[]
}

// created_at <= rejection <= resubmission <= updated_at <= published_at
function timeline(article: SeedArticle): Timeline {
  switch (article.status) {
    case 'published': {
      const publishedAt = faker.date.between({ from: NOW - 150 * DAY, to: NOW })
      const createdAt = daysBefore(publishedAt.getTime(), faker.number.int({ min: 5, max: 20 }))
      const reviews: Timeline['reviews'] = article.resubmitted
        ? [{ decision: 'rejected', createdAt: daysAfter(createdAt, 2) }]
        : []
      reviews.push({ decision: 'approved', createdAt: publishedAt })
      return { createdAt, updatedAt: publishedAt, publishedAt, reviews }
    }
    case 'in_review': {
      const createdAt = faker.date.between({ from: NOW - 14 * DAY, to: NOW - 3 * DAY })
      return article.resubmitted
        ? {
            createdAt,
            updatedAt: daysAfter(createdAt, 2),
            publishedAt: null,
            reviews: [{ decision: 'rejected', createdAt: daysAfter(createdAt, 1) }],
          }
        : { createdAt, updatedAt: daysAfter(createdAt, 1), publishedAt: null, reviews: [] }
    }
    case 'rejected': {
      const createdAt = faker.date.between({ from: NOW - 30 * DAY, to: NOW - 5 * DAY })
      const rejectedAt = daysAfter(createdAt, 2)
      return {
        createdAt,
        updatedAt: rejectedAt,
        publishedAt: null,
        reviews: [{ decision: 'rejected', createdAt: rejectedAt }],
      }
    }
    case 'draft': {
      const createdAt = faker.date.between({ from: NOW - 10 * DAY, to: NOW - DAY })
      return { createdAt, updatedAt: daysAfter(createdAt, 0.125), publishedAt: null, reviews: [] }
    }
  }
}

async function seed() {
  const existing = await db.$count(schema.users)
  if (existing > 0 && ifEmpty) {
    console.info('[seed] database already has data, skipping')
    return
  }
  if (existing > 0 && !reset) {
    console.error('[seed] database already has data, run with --reset to replace it')
    process.exit(1)
  }

  const passwordHash = await new Hash(new Scrypt({})).make(DEMO_PASSWORD)

  await db.transaction(async (tx) => {
    if (reset) {
      const tables = [
        schema.reviews,
        schema.articleTagLinks,
        schema.articles,
        schema.articleTags,
        schema.articleCategories,
        schema.doctorProfileSpecializations,
        schema.doctorSpecializations,
        schema.doctorProfiles,
        schema.users,
        schema.landingPage,
      ]
      const names = tables.map((table) => `"${getTableName(table)}"`).join(', ')
      await tx.execute(sql.raw(`TRUNCATE ${names} RESTART IDENTITY CASCADE`))
    }

    const specializationIds = new Map(specializations.map((name) => [name, ids()]))
    await tx.insert(schema.doctorSpecializations).values(
      specializations.map((name) => ({
        id: specializationIds.get(name)!,
        name,
        slug: slugify(name),
      })),
    )

    const categoryIds = new Map(categories.map((category) => [category.name, ids()]))
    await tx.insert(schema.articleCategories).values(
      categories.map((category) => ({
        id: categoryIds.get(category.name)!,
        name: category.name,
        slug: slugify(category.name),
      })),
    )

    const tagIds = new Map(tags.map((name) => [name, ids()]))
    await tx
      .insert(schema.articleTags)
      .values(tags.map((name) => ({ id: tagIds.get(name)!, name, slug: slugify(name) })))

    for (const account of Object.values(demoAccounts)) usedEmails.add(account.email)
    const staff: { email: string; role: Role; firstName: string; lastName: string; sex: Sex }[] = [
      { ...demoAccounts.admin, sex: 'female' },
      { ...demoAccounts.reviewer, sex: 'male' },
      ...Array.from({ length: REVIEWER_COUNT - 1 }, () => ({
        ...person(),
        role: 'reviewer' as const,
      })),
    ]
    const fixedDoctors: SeedDoctor[] = [
      {
        ...demoAccounts.doctor,
        sex: 'female',
        title: 'dr n. med.',
        specializations: ['kardiologia'],
      },
      {
        ...demoAccounts.otherDoctor,
        sex: 'male',
        title: 'lek.',
        specializations: ['pediatria'],
      },
      {
        ...demoAccounts.inactiveDoctor,
        sex: 'male',
        title: 'lek.',
        specializations: ['ortopedia'],
        isActive: false,
        noArticles: true,
      },
      {
        email: 'malgorzata.szczepanska-wroblewska@demo.local',
        firstName: 'Małgorzata',
        lastName: 'Szczepańska-Wróblewska',
        sex: 'female',
        title: 'prof. dr hab. n. med.',
        specializations: ['ginekologia', 'endokrynologia'],
        noArticles: true,
      },
    ]
    const doctors = [...fixedDoctors, ...generatedDoctors(DOCTOR_COUNT - fixedDoctors.length)]

    const avatars = avatarFiles([...doctors, ...staff])
    const withPhotos = await uploadAvatars([...avatars.values()])

    const userIds = new Map<string, string>()
    const users = [
      ...staff.map(({ sex: _, ...account }) => ({ ...account, isActive: true })),
      ...doctors.map((doctor) => ({
        email: doctor.email,
        firstName: doctor.firstName,
        lastName: doctor.lastName,
        role: 'doctor' as const,
        isActive: doctor.isActive ?? true,
      })),
    ].map((user) => {
      const id = ids()
      userIds.set(user.email, id)
      return {
        id,
        ...user,
        passwordHash,
        avatarUrl: withPhotos ? `/media/avatars/demo-${avatars.get(user.email)}` : null,
        createdAt: faker.date.between({ from: NOW - 240 * DAY, to: NOW - 180 * DAY }),
      }
    })
    await tx.insert(schema.users).values(users)

    const profileIds = new Map<string, string>()
    const profiles = doctors.map((doctor) => {
      const id = ids()
      profileIds.set(doctor.email, id)
      return {
        id,
        userId: userIds.get(doctor.email)!,
        title: doctor.title,
        pwzNumber: pwzNumber(),
        bio: faker.lorem.sentences({ min: 2, max: 3 }),
      }
    })
    await tx.insert(schema.doctorProfiles).values(profiles)
    await tx.insert(schema.doctorProfileSpecializations).values(
      doctors.flatMap((doctor) =>
        doctor.specializations.map((name) => ({
          doctorProfileId: profileIds.get(doctor.email)!,
          specializationId: specializationIds.get(name)!,
        })),
      ),
    )

    const authors = doctors.filter(
      (doctor) => !doctor.noArticles && doctor.email !== demoAccounts.doctor.email,
    )
    const reviewerIds = staff.map((account) => userIds.get(account.email)!)
    const articleRows: (typeof schema.articles.$inferInsert)[] = []
    const tagLinks: (typeof schema.articleTagLinks.$inferInsert)[] = []
    const reviewRows: (typeof schema.reviews.$inferInsert)[] = []

    // the demo doctor's own articles cover every status, the rest are drawn at random
    const demoDoctorArticles: SeedArticle[] = [
      { status: 'published', resubmitted: true },
      { status: 'published' },
      { status: 'in_review', resubmitted: true },
      { status: 'in_review' },
      { status: 'draft' },
      { status: 'rejected' },
    ]
    const remaining = { ...STATUS_COUNTS }
    for (const { status } of demoDoctorArticles) remaining[status]--
    const drawn = faker.helpers.shuffle(
      (Object.keys(remaining) as Status[]).flatMap((status) =>
        Array.from({ length: remaining[status] }, () => status),
      ),
    )

    for (const category of categories) {
      const candidates = category.specialization
        ? authors.filter((doctor) => doctor.specializations.includes(category.specialization!))
        : authors

      category.titles.forEach((title, index) => {
        const ownedByDemoDoctor = category.specialization === 'kardiologia' && index < 6
        const author = ownedByDemoDoctor ? fixedDoctors[0]! : candidates[index % candidates.length]!
        const status = ownedByDemoDoctor ? demoDoctorArticles[index]!.status : drawn.pop()!
        const article: SeedArticle = ownedByDemoDoctor
          ? demoDoctorArticles[index]!
          : {
              status,
              resubmitted:
                (status === 'published' && faker.datatype.boolean(0.2)) ||
                (status === 'in_review' && faker.datatype.boolean(0.3)),
            }
        const id = ids()
        const { reviews, ...dates } = timeline(article)

        articleRows.push({
          id,
          doctorId: profileIds.get(author.email)!,
          categoryId: categoryIds.get(category.name)!,
          title,
          slug: slugify(title),
          content: articleContent(),
          status: article.status,
          ...dates,
        })

        for (const name of faker.helpers.arrayElements(category.tags, { min: 2, max: 3 })) {
          tagLinks.push({ articleId: id, tagId: tagIds.get(name)! })
        }

        for (const review of reviews) {
          reviewRows.push({
            id: ids(),
            articleId: id,
            reviewerId: faker.helpers.arrayElement(reviewerIds),
            decision: review.decision,
            comment:
              review.decision === 'rejected' ? faker.helpers.arrayElement(rejectionComments) : null,
            createdAt: review.createdAt,
          })
        }
      })
    }

    await tx.insert(schema.articles).values(articleRows)
    await tx.insert(schema.articleTagLinks).values(tagLinks)
    await tx.insert(schema.reviews).values(reviewRows)
    await tx.insert(schema.landingPage).values({
      id: ids(),
      bannerUrl: null,
      title: landing.title,
      description: landing.description,
      updatedAt: new Date(NOW),
    })

    console.info(
      `[seed] ${users.length} users, ${profiles.length} doctors, ${withPhotos ? avatars.size : 0} photos, ${articleRows.length} articles, ${reviewRows.length} reviews`,
    )
  })
}

try {
  await seed()
} finally {
  await client.end()
}
