import { generateHTML } from '@tiptap/html/server'
import { StarterKit } from '@tiptap/starter-kit'
import type { JSONContent } from '@tiptap/vue-3'
import { and, count, desc, eq, inArray, type SQL } from 'drizzle-orm'
import type { PublicArticleQuery } from '../../shared/schemas/public'
import { articleStarterKit } from '../../shared/utils/article-content'
import { bindShortWords } from '../../shared/utils/typography'
import { useDb } from '../db'
import { articleCategories, articles, doctorProfiles } from '../db/schema'

const collator = new Intl.Collator('pl')
const extensions = [StarterKit.configure(articleStarterKit)]
const EXCERPT_LENGTH = 220

const published = eq(articles.status, 'published')

const doctorQuery = {
  columns: { id: true, title: true, pwzNumber: true, avatarUrl: true },
  with: {
    user: { columns: { firstName: true, lastName: true } },
    specializations: { with: { specialization: { columns: { name: true } } } },
  },
} as const

type DoctorRow = {
  id: string
  title: string | null
  pwzNumber: string
  avatarUrl: string | null
  user: { firstName: string; lastName: string }
  specializations: { specialization: { name: string } }[]
}

function toPublicDoctor({ user, specializations, pwzNumber, avatarUrl, ...doctor }: DoctorRow) {
  return {
    ...doctor,
    name: `${user.firstName} ${user.lastName}`,
    initials: `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase(),
    pwz: pwzNumber,
    photoUrl: avatarUrl ?? undefined,
    specializations: specializations
      .map(({ specialization }) => specialization.name)
      .sort(collator.compare),
  }
}

function bindText(node: JSONContent): JSONContent {
  if (node.text) return { ...node, text: bindShortWords(node.text) }
  return node.content ? { ...node, content: node.content.map(bindText) } : node
}

function plainText(node: JSONContent): string {
  if (node.type === 'hardBreak') return ' '
  return node.text ?? (node.content ?? []).map(plainText).join('')
}

function excerpt(content: JSONContent) {
  const lead = content.content?.find((node) => node.type === 'paragraph' && plainText(node).trim())
  const text = lead ? plainText(lead).replace(/\s+/g, ' ').trim() : ''
  if (text.length <= EXCERPT_LENGTH) return text
  const cut = text.lastIndexOf(' ', EXCERPT_LENGTH)
  return `${text.slice(0, cut > 0 ? cut : EXCERPT_LENGTH).replace(/[\s,;:.]+$/, '')}…`
}

const articleQuery = {
  columns: { slug: true, title: true, content: true, publishedAt: true },
  with: {
    category: { columns: { name: true, slug: true } },
    doctor: doctorQuery,
  },
} as const

type ArticleRow = {
  slug: string
  title: string
  content: JSONContent
  publishedAt: Date | null
  category: { name: string; slug: string }
  doctor: DoctorRow
}

function toTeaser({ content, doctor, publishedAt, ...article }: ArticleRow) {
  return {
    ...article,
    excerpt: excerpt(bindText(content)),
    publishedAt: publishedAt!,
    doctor: toPublicDoctor(doctor),
  }
}

async function categoryId(slug: string) {
  const category = await useDb().query.articleCategories.findFirst({
    columns: { id: true },
    where: eq(articleCategories.slug, slug),
  })
  return category?.id
}

export async function listPublishedArticles(query: PublicArticleQuery) {
  const filters: SQL[] = [published]
  if (query.category) {
    const id = await categoryId(query.category)
    if (!id) return { items: [], total: 0, page: query.page, pageSize: query.limit }
    filters.push(eq(articles.categoryId, id))
  }
  if (query.doctor) filters.push(eq(articles.doctorId, query.doctor))
  const where = and(...filters)

  const db = useDb()
  const [total, rows] = await Promise.all([
    db.$count(articles, where),
    db.query.articles.findMany({
      ...articleQuery,
      where,
      orderBy: [desc(articles.publishedAt), desc(articles.id)],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    }),
  ])
  return { items: rows.map(toTeaser), total, page: query.page, pageSize: query.limit }
}

export async function getPublishedArticle(slug: string) {
  const article = await useDb().query.articles.findFirst({
    columns: { ...articleQuery.columns, updatedAt: true },
    with: {
      ...articleQuery.with,
      tags: { with: { tag: { columns: { name: true, slug: true } } } },
    },
    where: and(eq(articles.slug, slug), published),
  })
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }
  const { tags, updatedAt, ...rest } = article
  return {
    ...toTeaser(rest),
    updatedAt,
    html: generateHTML(bindText(rest.content), extensions),
    tags: tags.map(({ tag }) => tag).sort((a, b) => collator.compare(a.name, b.name)),
  }
}

export async function listPublicCategories() {
  const rows = await useDb()
    .select({
      name: articleCategories.name,
      slug: articleCategories.slug,
      articleCount: count(articles.id),
    })
    .from(articleCategories)
    .innerJoin(articles, and(eq(articles.categoryId, articleCategories.id), published))
    .groupBy(articleCategories.id)
  return rows.sort((a, b) => collator.compare(a.name, b.name))
}

export async function listPublicDoctors() {
  const db = useDb()
  const rows = await db.query.doctorProfiles.findMany({
    ...doctorQuery,
    where: inArray(
      doctorProfiles.id,
      db.select({ id: articles.doctorId }).from(articles).where(published),
    ),
  })
  return rows
    .map(toPublicDoctor)
    .sort((a, b) => collator.compare(a.name.split(' ').at(-1)!, b.name.split(' ').at(-1)!))
}
