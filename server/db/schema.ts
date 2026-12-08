import type { JSONContent } from '@tiptap/vue-3'
import { relations } from 'drizzle-orm'
import {
  boolean,
  foreignKey,
  index,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { ARTICLE_STATUSES, REVIEW_DECISIONS } from '../../shared/utils/article-workflow'
import { ROLES } from '../../shared/utils/roles'

export const role = pgEnum('role', ROLES)
export const articleStatus = pgEnum('article_status', ARTICLE_STATUSES)
export const reviewDecision = pgEnum('review_decision', REVIEW_DECISIONS)

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  role: role('role').notNull(),
  avatarUrl: text('avatar_url'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: createdAt(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
})

export const doctorProfiles = pgTable('doctor_profiles', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: 'restrict' }),
  title: text('title'),
  pwzNumber: text('pwz_number').notNull().unique(),
  bio: text('bio'),
})

export const doctorSpecializations = pgTable('doctor_specializations', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
})

export const doctorProfileSpecializations = pgTable(
  'doctor_profile_specializations',
  {
    doctorProfileId: uuid('doctor_profile_id').notNull(),
    specializationId: uuid('specialization_id').notNull(),
  },
  (t) => [
    primaryKey({
      name: 'doctor_profile_specializations_pk',
      columns: [t.doctorProfileId, t.specializationId],
    }),
    foreignKey({
      name: 'doctor_profile_specializations_profile_fk',
      columns: [t.doctorProfileId],
      foreignColumns: [doctorProfiles.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'doctor_profile_specializations_specialization_fk',
      columns: [t.specializationId],
      foreignColumns: [doctorSpecializations.id],
    }).onDelete('cascade'),
    index().on(t.specializationId),
  ],
)

export const articleCategories = pgTable('article_categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
})

export const articleTags = pgTable('article_tags', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
})

export const articles = pgTable(
  'articles',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    doctorId: uuid('doctor_id')
      .notNull()
      .references(() => doctorProfiles.id, { onDelete: 'restrict' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => articleCategories.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    slug: text('slug').notNull().unique(),
    content: jsonb('content').$type<JSONContent>().notNull(),
    status: articleStatus('status').notNull().default('draft'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t) => [index().on(t.doctorId), index().on(t.categoryId), index().on(t.status, t.publishedAt)],
)

export const articleTagLinks = pgTable(
  'article_tag_links',
  {
    articleId: uuid('article_id')
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    tagId: uuid('tag_id')
      .notNull()
      .references(() => articleTags.id, { onDelete: 'cascade' }),
  },
  (t) => [primaryKey({ columns: [t.articleId, t.tagId] }), index().on(t.tagId)],
)

export const reviews = pgTable(
  'reviews',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    articleId: uuid('article_id')
      .notNull()
      .references(() => articles.id, { onDelete: 'restrict' }),
    reviewerId: uuid('reviewer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    decision: reviewDecision('decision').notNull(),
    comment: text('comment'),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.articleId, t.createdAt), index().on(t.reviewerId)],
)

export const landingPage = pgTable('landing_page', {
  id: uuid('id').primaryKey().defaultRandom(),
  bannerUrl: text('banner_url'),
  title: text('title').notNull(),
  description: text('description').notNull(),
  updatedAt: updatedAt(),
})

export const usersRelations = relations(users, ({ one, many }) => ({
  doctorProfile: one(doctorProfiles),
  reviews: many(reviews),
}))

export const doctorProfilesRelations = relations(doctorProfiles, ({ one, many }) => ({
  user: one(users, { fields: [doctorProfiles.userId], references: [users.id] }),
  specializations: many(doctorProfileSpecializations),
  articles: many(articles),
}))

export const doctorSpecializationsRelations = relations(doctorSpecializations, ({ many }) => ({
  doctorProfiles: many(doctorProfileSpecializations),
}))

export const doctorProfileSpecializationsRelations = relations(
  doctorProfileSpecializations,
  ({ one }) => ({
    doctorProfile: one(doctorProfiles, {
      fields: [doctorProfileSpecializations.doctorProfileId],
      references: [doctorProfiles.id],
    }),
    specialization: one(doctorSpecializations, {
      fields: [doctorProfileSpecializations.specializationId],
      references: [doctorSpecializations.id],
    }),
  }),
)

export const articleCategoriesRelations = relations(articleCategories, ({ many }) => ({
  articles: many(articles),
}))

export const articleTagsRelations = relations(articleTags, ({ many }) => ({
  articles: many(articleTagLinks),
}))

export const articlesRelations = relations(articles, ({ one, many }) => ({
  doctor: one(doctorProfiles, { fields: [articles.doctorId], references: [doctorProfiles.id] }),
  category: one(articleCategories, {
    fields: [articles.categoryId],
    references: [articleCategories.id],
  }),
  tags: many(articleTagLinks),
  reviews: many(reviews),
}))

export const articleTagLinksRelations = relations(articleTagLinks, ({ one }) => ({
  article: one(articles, { fields: [articleTagLinks.articleId], references: [articles.id] }),
  tag: one(articleTags, { fields: [articleTagLinks.tagId], references: [articleTags.id] }),
}))

export const reviewsRelations = relations(reviews, ({ one }) => ({
  article: one(articles, { fields: [reviews.articleId], references: [articles.id] }),
  reviewer: one(users, { fields: [reviews.reviewerId], references: [users.id] }),
}))
