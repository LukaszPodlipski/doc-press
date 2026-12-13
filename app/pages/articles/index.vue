<script setup lang="ts">
import type { SelectItem } from '@nuxt/ui'
import type { LocationQueryRaw } from 'vue-router'
import { PUBLIC_PAGE_SIZE } from '#shared/schemas/public'

const route = useRoute()
const { t } = useI18n()
const param = (name: string) => {
  const value = route.query[name]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}
const page = computed(() => Math.max(1, Number(route.query.page) || 1))
const category = computed(() => param('category'))
const doctor = computed(() => param('doctor'))
const q = computed(() => param('q'))

const [{ data: articles, error, refresh }, { data: categories }, { data: doctors }] =
  await Promise.all([
    useFetch('/api/articles', { key: 'articles', query: { page, category, doctor, q } }),
    useFetch('/api/categories', { key: 'public-categories', default: () => [] }),
    useFetch('/api/doctors', { key: 'public-doctors', default: () => [] }),
  ])

const activeCategory = computed(() => categories.value.find(({ slug }) => slug === category.value))
const heading = computed(() => activeCategory.value?.name ?? t('articles.title'))
const filtered = computed(() => !!(category.value || doctor.value || q.value))

const description = computed(() =>
  activeCategory.value
    ? t('articles.categoryDescription', { category: activeCategory.value.name })
    : t('articles.description'),
)

useSeoMeta({
  title: () =>
    q.value ? t('articles.searchTitle', { heading: heading.value, q: q.value }) : heading.value,
  description,
  ogTitle: heading,
  ogDescription: description,
  robots: () => (q.value || doctor.value ? 'noindex, follow' : undefined),
})

function withQuery(patch: LocationQueryRaw) {
  return { path: '/articles', query: { ...route.query, page: undefined, ...patch } }
}

const search = ref(q.value ?? '')
watch(q, (value) => {
  search.value = value ?? ''
})

function submitSearch() {
  navigateTo(withQuery({ q: search.value.trim() || undefined }))
}

const doctorOptions = computed<SelectItem[]>(() => [
  { label: t('common.allDoctors'), value: 'all' },
  ...doctors.value
    .filter(({ articleCount }) => articleCount > 0)
    .map(({ id, title, name }) => ({ label: title ? bindTitle(title, name) : name, value: id })),
])
const selectedDoctor = computed({
  get: () => doctor.value ?? 'all',
  set: (value: string) => navigateTo(withQuery({ doctor: value === 'all' ? undefined : value })),
})

const summary = computed(() => {
  if (!articles.value) return ''
  const count = t('common.articleCount', articles.value.total)
  return q.value ? t('articles.summaryForQuery', { count, q: q.value }) : count
})

const emptyMessage = computed(() => {
  if (page.value > 1) return t('common.noMoreArticles')
  if (q.value) return t('articles.noResults', { q: q.value })
  if (filtered.value) return t('articles.noFilterResults')
  return t('common.noPublishedArticles')
})

const sectionLink =
  'flex min-h-11 items-center justify-between gap-4 rounded-full border px-4 text-base transition-colors hover:border-primary hover:text-primary lg:min-h-12 lg:rounded-none lg:border-0 lg:px-0'
const sectionState = (active: boolean) =>
  active ? 'border-primary font-medium text-primary' : 'border-default text-default'

const pageLink = (target: number) => ({
  query: { ...route.query, page: target > 1 ? target : undefined },
})
</script>

<template>
  <UContainer class="grid gap-12 py-10 sm:py-14 lg:grid-cols-12 lg:gap-16">
    <section aria-labelledby="articles-heading" class="lg:col-span-8">
      <div class="border-b-3 border-double border-default pb-5">
        <h1
          id="articles-heading"
          class="font-serif text-4xl font-semibold tracking-[-0.015em] text-highlighted sm:text-5xl"
        >
          {{ heading }}
        </h1>
        <p v-if="articles" class="mt-3 text-base text-muted" aria-live="polite">{{ summary }}</p>

        <div class="mt-6 flex flex-wrap gap-3">
          <form
            role="search"
            action="/articles"
            method="get"
            class="min-w-0 flex-1 basis-72"
            @submit.prevent="submitSearch"
          >
            <input v-if="category" type="hidden" name="category" :value="category" />
            <input v-if="doctor" type="hidden" name="doctor" :value="doctor" />
            <UFieldGroup size="lg" class="w-full">
              <UInput
                v-model="search"
                name="q"
                type="search"
                icon="i-lucide-search"
                :placeholder="$t('articles.searchPlaceholder')"
                :aria-label="$t('articles.searchPlaceholder')"
                autocomplete="off"
                class="min-w-0 flex-1"
              />
              <UButton type="submit" :label="$t('common.search')" />
            </UFieldGroup>
          </form>
          <USelect
            v-model="selectedDoctor"
            :items="doctorOptions"
            size="lg"
            :aria-label="$t('articles.doctor')"
            class="w-full sm:w-64"
          />
        </div>
      </div>

      <div v-if="error" class="flex flex-wrap items-center gap-4 pt-8">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{ $t('common.articlesLoadFailed') }}
        </p>
        <UButton :label="$t('common.retry')" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <template v-else-if="articles">
        <ol v-if="articles.items.length" class="divide-y divide-default">
          <li v-for="article in articles.items" :key="article.slug" class="py-6">
            <ArticleTeaser :article="article" :level="2" :show-category="!activeCategory" />
          </li>
        </ol>
        <div v-else class="pt-8">
          <p class="max-w-xl text-lg text-pretty text-muted">{{ emptyMessage }}</p>
          <UButton
            v-if="page > 1 || filtered"
            to="/articles"
            :label="$t('common.allArticles')"
            color="neutral"
            variant="outline"
            class="mt-4"
          />
        </div>

        <UPagination
          v-if="articles.total > PUBLIC_PAGE_SIZE"
          :page="page"
          :total="articles.total"
          :items-per-page="PUBLIC_PAGE_SIZE"
          :to="pageLink"
          class="mt-6"
        />
      </template>
    </section>

    <nav aria-labelledby="sections-heading" class="lg:col-span-4 lg:pt-3">
      <h2 id="sections-heading" class="font-serif text-2xl font-semibold text-highlighted">
        {{ $t('common.sections') }}
      </h2>
      <ul
        class="mt-3 flex flex-wrap gap-2 lg:block lg:divide-y lg:divide-default lg:border-y lg:border-default"
      >
        <li>
          <NuxtLink
            :to="withQuery({ category: undefined })"
            :class="[sectionLink, sectionState(!category)]"
            :aria-current="!category ? 'page' : undefined"
          >
            {{ $t('common.all') }}
          </NuxtLink>
        </li>
        <li v-for="item in categories" :key="item.slug">
          <NuxtLink
            :to="withQuery({ category: item.slug })"
            :class="[sectionLink, sectionState(item.slug === category)]"
            :aria-current="item.slug === category ? 'page' : undefined"
          >
            {{ item.name }}
            <span class="text-sm text-dimmed tabular-nums">{{ item.articleCount }}</span>
          </NuxtLink>
        </li>
      </ul>
    </nav>
  </UContainer>
</template>
