import type { User } from '#auth-utils'
import { and, asc, desc, eq, inArray, like, ne, type SQL } from 'drizzle-orm'
import type { ArticleInput } from '../../shared/schemas/article'
import { isEditable } from '../../shared/utils/article-workflow'
import { slugify } from '../../shared/utils/slugify'
import { useDb, type Db, type Tx } from '../db'
import {
  articleCategories,
  articleTagLinks,
  articleTags,
  articles,
  doctorProfiles,
  reviews,
} from '../db/schema'

async function doctorProfileId(db: Db | Tx, actor: User) {
  const profile = await db.query.doctorProfiles.findFirst({
    columns: { id: true },
    where: eq(doctorProfiles.userId, actor.id),
  })
  if (!profile) {
    throw createError({ statusCode: 403, statusMessage: 'Only a doctor has articles' })
  }
  return profile.id
}

export async function lockArticle(tx: Tx, id: string) {
  const [article] = await tx.select().from(articles).where(eq(articles.id, id)).for('update')
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }
  return article
}

export async function lockOwnArticle(tx: Tx, actor: User, id: string) {
  const article = await lockArticle(tx, id)
  if (article.doctorId !== (await doctorProfileId(tx, actor))) {
    throw createError({ statusCode: 403, statusMessage: 'Not your article' })
  }
  return article
}

async function uniqueSlug(tx: Tx, title: string, articleId?: string) {
  const base = slugify(title) || 'artykul'
  const rows = await tx
    .select({ slug: articles.slug })
    .from(articles)
    .where(and(like(articles.slug, `${base}%`), articleId ? ne(articles.id, articleId) : undefined))
  const taken = new Set(rows.map((row) => row.slug))

  let slug = base
  for (let n = 2; taken.has(slug); n++) {
    slug = `${base}-${n}`
  }
  return slug
}

async function assertReferencesExist(tx: Tx, { categoryId, tagIds }: ArticleInput) {
  const category = await tx.query.articleCategories.findFirst({
    columns: { id: true },
    where: eq(articleCategories.id, categoryId),
  })
  const tagCount = tagIds.length ? await tx.$count(articleTags, inArray(articleTags.id, tagIds)) : 0
  if (!category || tagCount !== tagIds.length) {
    throw createError({ statusCode: 422, statusMessage: 'Unknown category or tag' })
  }
}

async function replaceTags(tx: Tx, articleId: string, tagIds: string[]) {
  await tx.delete(articleTagLinks).where(eq(articleTagLinks.articleId, articleId))
  if (tagIds.length) {
    await tx.insert(articleTagLinks).values(tagIds.map((tagId) => ({ articleId, tagId })))
  }
}

export const authorQuery = {
  columns: { id: true, title: true },
  with: { user: { columns: { firstName: true, lastName: true } } },
} as const

export function toAuthor({
  user,
  ...doctor
}: {
  id: string
  title: string | null
  user: { firstName: string; lastName: string }
}) {
  return { ...doctor, ...user }
}

async function listArticles(where?: SQL) {
  const rows = await useDb().query.articles.findMany({
    columns: {
      id: true,
      title: true,
      slug: true,
      status: true,
      updatedAt: true,
      publishedAt: true,
    },
    with: {
      doctor: authorQuery,
      category: { columns: { id: true, name: true } },
      reviews: {
        columns: { decision: true, comment: true, createdAt: true },
        orderBy: desc(reviews.createdAt),
        limit: 1,
      },
    },
    where,
    orderBy: desc(articles.updatedAt),
  })
  return rows.map(({ reviews, doctor, ...article }) => ({
    ...article,
    doctor: toAuthor(doctor),
    lastReview: reviews[0] ?? null,
  }))
}

export async function listOwnArticles(actor: User) {
  return listArticles(eq(articles.doctorId, await doctorProfileId(useDb(), actor)))
}

export function listAllArticles() {
  return listArticles()
}

export async function findArticleDetails(id: string) {
  const article = await useDb().query.articles.findFirst({
    where: eq(articles.id, id),
    with: {
      doctor: authorQuery,
      category: { columns: { id: true, name: true } },
      tags: { with: { tag: { columns: { id: true, name: true } } } },
      reviews: {
        columns: { decision: true, comment: true, createdAt: true },
        orderBy: asc(reviews.createdAt),
      },
    },
  })
  if (!article) {
    throw createError({ statusCode: 404, statusMessage: 'Article not found' })
  }

  const { tags, doctor, ...rest } = article
  return { ...rest, doctor: toAuthor(doctor), tags: tags.map(({ tag }) => tag) }
}

export async function getOwnArticle(actor: User, id: string) {
  const article = await findArticleDetails(id)
  if (article.doctorId !== (await doctorProfileId(useDb(), actor))) {
    throw createError({ statusCode: 403, statusMessage: 'Not your article' })
  }
  return article
}

export async function createDraft(actor: User, input: ArticleInput) {
  const id = await useDb().transaction(async (tx) => {
    const doctorId = await doctorProfileId(tx, actor)
    await assertReferencesExist(tx, input)

    const [article] = await tx
      .insert(articles)
      .values({
        doctorId,
        categoryId: input.categoryId,
        title: input.title,
        slug: await uniqueSlug(tx, input.title),
        content: input.content,
      })
      .returning({ id: articles.id })
    await replaceTags(tx, article!.id, input.tagIds)
    return article!.id
  })
  return getOwnArticle(actor, id)
}

async function saveArticle(tx: Tx, article: typeof articles.$inferSelect, input: ArticleInput) {
  await assertReferencesExist(tx, input)

  const keepSlug = input.title === article.title || article.status === 'published'
  await tx
    .update(articles)
    .set({
      categoryId: input.categoryId,
      title: input.title,
      slug: keepSlug ? article.slug : await uniqueSlug(tx, input.title, article.id),
      content: input.content,
    })
    .where(eq(articles.id, article.id))
  await replaceTags(tx, article.id, input.tagIds)
}

export async function updateDraft(actor: User, id: string, input: ArticleInput) {
  await useDb().transaction(async (tx) => {
    const article = await lockOwnArticle(tx, actor, id)
    if (!isEditable(article.status)) {
      throw createError({
        statusCode: 409,
        statusMessage: `Cannot edit an article in ${article.status}`,
      })
    }
    await saveArticle(tx, article, input)
  })
  return getOwnArticle(actor, id)
}

export async function updateAnyArticle(id: string, input: ArticleInput) {
  await useDb().transaction(async (tx) => saveArticle(tx, await lockArticle(tx, id), input))
  return findArticleDetails(id)
}

export async function deleteDraft(actor: User, id: string) {
  await useDb().transaction(async (tx) => {
    const article = await lockOwnArticle(tx, actor, id)
    if (article.status !== 'draft') {
      throw createError({
        statusCode: 409,
        statusMessage: `Cannot delete an article in ${article.status}`,
      })
    }
    await tx.delete(articles).where(eq(articles.id, id))
  })
}

export async function deleteAnyArticle(id: string) {
  await useDb().transaction(async (tx) => {
    await lockArticle(tx, id)
    await tx.delete(reviews).where(eq(reviews.articleId, id))
    await tx.delete(articles).where(eq(articles.id, id))
  })
}
