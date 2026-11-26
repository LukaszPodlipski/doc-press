<script setup lang="ts">
const slug = useRoute().params.slug as string

const { data: article, error } = await useFetch(`/api/articles/${slug}`, {
  key: `article-${slug}`,
})
if (error.value || !article.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Article not found',
    fatal: true,
  })
}

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })
const day = (value: string) => value.slice(0, 10)

const author = computed(() => {
  const { title, name } = article.value!.doctor
  return title ? bindTitle(title, name) : name
})
const updated = computed(
  () => article.value && day(article.value.updatedAt) > day(article.value.publishedAt),
)

useSeoMeta({
  title: () => article.value?.title,
  description: () => article.value?.excerpt,
  ogTitle: () => article.value?.title,
  ogDescription: () => article.value?.excerpt,
  ogType: 'article',
  articlePublishedTime: () => article.value?.publishedAt,
  articleModifiedTime: () => article.value?.updatedAt,
  articleSection: () => article.value?.category.name,
  articleTag: () => article.value?.tags.map(({ name }) => name),
  author: () => author.value,
})
</script>

<template>
  <UContainer v-if="article" as="article" class="max-w-3xl py-10 sm:py-14">
    <NuxtLink
      :to="{ path: '/articles', query: { category: article.category.slug } }"
      class="text-base font-medium text-primary hover:underline"
    >
      {{ article.category.name }}
    </NuxtLink>
    <h1
      class="mt-3 font-serif text-4xl leading-[1.08] font-semibold tracking-[-0.015em] text-balance wrap-break-word text-highlighted sm:text-5xl"
    >
      {{ bindShortWords(article.title) }}
    </h1>

    <div class="mt-8 border-y-3 border-double border-default py-6">
      <NuxtLink
        :to="`/doctors/${article.doctor.id}`"
        class="inline-flex flex-wrap items-center gap-5 rounded-md"
        :aria-label="`Profil autora: ${author}`"
      >
        <DoctorAvatar :doctor="article.doctor" size="3xl" />
        <DoctorStamp :doctor="article.doctor" size="md" press />
      </NuxtLink>
      <p class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span>
          Opublikowano
          <time :datetime="article.publishedAt">
            {{ dateFormat.format(new Date(article.publishedAt)) }}
          </time>
        </span>
        <span v-if="updated">
          · zaktualizowano
          <time :datetime="article.updatedAt">
            {{ dateFormat.format(new Date(article.updatedAt)) }}
          </time>
        </span>
      </p>
    </div>

    <!-- eslint-disable-next-line vue/no-v-html -- rendered on the server from validated Tiptap JSON -->
    <div class="article-body mt-10" v-html="article.html" />

    <ul v-if="article.tags.length" aria-label="Tagi" class="mt-12 flex flex-wrap gap-2">
      <li v-for="tag in article.tags" :key="tag.slug">
        <UBadge :label="tag.name" color="neutral" variant="outline" size="lg" />
      </li>
    </ul>

    <p class="mt-10 flex gap-2 border-t border-default pt-6 text-sm text-muted">
      <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0" />
      Artykuł ma charakter edukacyjny i nie zastępuje wizyty u lekarza.
    </p>
  </UContainer>
</template>

<style scoped>
.article-body {
  color: var(--ui-text);
  font-size: 1.125rem;
  line-height: 1.75;
  overflow-wrap: break-word;
}

.article-body :deep(:where(p, ul, ol, blockquote)) {
  margin-top: 1.25em;
}

.article-body :deep(> :first-child) {
  margin-top: 0;
}

.article-body :deep(:where(h2, h3, h4)) {
  color: var(--ui-text-highlighted);
  font-family: var(--font-serif);
  font-weight: 600;
  text-wrap: balance;
}

.article-body :deep(h2) {
  margin-top: 2.2em;
  font-size: 1.75rem;
  line-height: 1.2;
}

.article-body :deep(h3) {
  margin-top: 1.8em;
  font-size: 1.375rem;
  line-height: 1.3;
}

.article-body :deep(h4) {
  margin-top: 1.6em;
  font-size: 1.1875rem;
  line-height: 1.4;
}

.article-body :deep(:where(ul, ol)) {
  padding-inline-start: 1.5em;
}

.article-body :deep(ul) {
  list-style: disc;
}

.article-body :deep(ol) {
  list-style: decimal;
}

.article-body :deep(li) {
  margin-top: 0.4em;
  padding-inline-start: 0.25em;
}

.article-body :deep(li > p) {
  margin-top: 0;
}

.article-body :deep(li::marker) {
  color: var(--ui-primary);
}

.article-body :deep(blockquote) {
  padding-inline-start: 1.25em;
  border-inline-start: 3px solid var(--ui-primary);
  color: var(--ui-text-toned);
  font-style: italic;
}

.article-body :deep(hr) {
  margin-block: 2.5em;
  border-color: var(--ui-border);
}

.article-body :deep(a) {
  color: var(--ui-primary);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.article-body :deep(strong) {
  color: var(--ui-text-highlighted);
  font-weight: 600;
}
</style>
