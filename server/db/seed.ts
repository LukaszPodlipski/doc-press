// Deterministic demo/test data: `pnpm db:seed [--reset]`. Dev and test only.
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import { fakerPL as faker } from '@faker-js/faker'
import type { JSONContent } from '@tiptap/vue-3'
import { getTableName, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { DEMO_PASSWORD, demoAccounts } from '../../shared/demo-accounts'
import { pwzCheckDigit } from '../../shared/utils/pwz'
import { slugify } from '../../shared/utils/slugify'
import * as schema from './schema'
import {
  bioExtras,
  categories,
  closingNote,
  landing,
  rejectionComments,
  specializationBios,
  specializations,
  tags,
  type SeedCategory,
  type SeedArticle,
} from './seed-content'

type Role = (typeof schema.role.enumValues)[number]

interface SeedDoctor {
  email: string
  firstName: string
  lastName: string
  title: string
  specializations: string[]
  isActive?: boolean
  /** never gets articles, for the "doctor without published articles" case */
  noArticles?: boolean
}

const DAY = 24 * 60 * 60 * 1000
const NOW = new Date('2026-10-20T08:00:00Z').getTime()
const TITLES = ['lek.', 'dr n. med.', 'dr hab. n. med.', 'prof. dr hab. n. med.']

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

function generatedDoctors(): SeedDoctor[] {
  const primary = [
    'dermatologia',
    'neurologia',
    'endokrynologia',
    'psychiatria',
    'ortopedia',
    'ginekologia',
    'dermatologia',
    'endokrynologia',
    'psychiatria',
  ]
  const extra = specializations.filter((name) => name !== 'kardiologia' && name !== 'pediatria')
  const emails = new Set<string>()

  return primary.map((specialization) => {
    const sex = faker.helpers.arrayElement(['female', 'male'] as const)
    const firstName = faker.person.firstName(sex)
    // fakerPL returns masculine surnames for women too: Sobolewski -> Sobolewska
    const lastName =
      sex === 'female'
        ? faker.person.lastName(sex).replace(/(sk|ck|dzk)i$/, '$1a')
        : faker.person.lastName(sex)
    const second = faker.datatype.boolean(0.4)
      ? faker.helpers.arrayElement(extra.filter((name) => name !== specialization))
      : undefined

    let email = `${slugify(firstName)}.${slugify(lastName)}@demo.local`
    for (let n = 2; emails.has(email); n++) {
      email = `${slugify(firstName)}.${slugify(lastName)}${n}@demo.local`
    }
    emails.add(email)

    return {
      email,
      firstName,
      lastName,
      title: faker.helpers.arrayElement(TITLES),
      specializations: second ? [specialization, second] : [specialization],
    }
  })
}

function paragraph(text: string): JSONContent {
  return { type: 'paragraph', content: [{ type: 'text', text }] }
}

function heading(text: string): JSONContent {
  return { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text }] }
}

function articleContent(category: SeedCategory, article: SeedArticle): JSONContent {
  const sections = faker.helpers.arrayElements(category.sections, 2)
  return {
    type: 'doc',
    content: [
      paragraph(article.lead),
      ...sections.flatMap((section) => [heading(section.heading), paragraph(section.text)]),
      heading(category.checklist.heading),
      {
        type: 'bulletList',
        content: category.checklist.items.map((item) => ({
          type: 'listItem',
          content: [paragraph(item)],
        })),
      },
      paragraph(closingNote),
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

    const staff: { email: string; role: Role }[] = [demoAccounts.admin, demoAccounts.reviewer]
    const doctors: SeedDoctor[] = [
      {
        email: demoAccounts.doctor.email,
        firstName: 'Anna',
        lastName: 'Nowicka',
        title: 'dr n. med.',
        specializations: ['kardiologia'],
      },
      {
        email: demoAccounts.otherDoctor.email,
        firstName: 'Piotr',
        lastName: 'Zieliński',
        title: 'lek.',
        specializations: ['pediatria'],
      },
      {
        email: demoAccounts.inactiveDoctor.email,
        firstName: 'Marek',
        lastName: 'Kowalczyk',
        title: 'lek.',
        specializations: ['ortopedia'],
        isActive: false,
        noArticles: true,
      },
      {
        email: 'malgorzata.szczepanska-wroblewska@demo.local',
        firstName: 'Małgorzata',
        lastName: 'Szczepańska-Wróblewska',
        title: 'prof. dr hab. n. med.',
        specializations: ['ginekologia', 'endokrynologia'],
        noArticles: true,
      },
      ...generatedDoctors(),
    ]

    const userIds = new Map<string, string>()
    const users = [
      ...staff.map((account) => ({ ...account, isActive: true })),
      ...doctors.map((doctor) => ({
        email: doctor.email,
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
        firstName: doctor.firstName,
        lastName: doctor.lastName,
        title: doctor.title,
        pwzNumber: pwzNumber(),
        bio: [
          specializationBios[doctor.specializations[0]!],
          ...faker.helpers.arrayElements(bioExtras, { min: 1, max: 2 }),
        ].join(' '),
        avatarUrl: null,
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

    const authors = doctors.filter((doctor) => !doctor.noArticles)
    const generatedAuthors = authors.slice(2)
    const reviewerId = userIds.get(demoAccounts.reviewer.email)!
    const articleRows: (typeof schema.articles.$inferInsert)[] = []
    const tagLinks: (typeof schema.articleTagLinks.$inferInsert)[] = []
    const reviewRows: (typeof schema.reviews.$inferInsert)[] = []

    for (const category of categories) {
      const candidates = category.specialization
        ? authors.filter((doctor) => doctor.specializations.includes(category.specialization!))
        : generatedAuthors

      category.articles.forEach((article, index) => {
        const id = ids()
        const author = candidates[index % candidates.length]!
        const { reviews, ...dates } = timeline(article)

        articleRows.push({
          id,
          doctorId: profileIds.get(author.email)!,
          categoryId: categoryIds.get(category.name)!,
          title: article.title,
          slug: article.slug ?? slugify(article.title),
          content: articleContent(category, article),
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
            reviewerId,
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
      `[seed] ${users.length} users, ${profiles.length} doctors, ${articleRows.length} articles, ${reviewRows.length} reviews`,
    )
  })
}

try {
  await seed()
} finally {
  await client.end()
}
