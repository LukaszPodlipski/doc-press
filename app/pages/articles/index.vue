<script setup lang="ts">
import { PUBLIC_PAGE_SIZE } from '#shared/schemas/public'

const route = useRoute()
const page = computed(() => Math.max(1, Number(route.query.page) || 1))
const category = computed(() =>
  typeof route.query.category === 'string' ? route.query.category : undefined,
)

const [{ data: articles, error, refresh }, { data: categories }] = await Promise.all([
  useFetch('/api/articles', { key: 'articles', query: { page, category } }),
  useFetch('/api/categories', { key: 'public-categories', default: () => [] }),
])

const activeCategory = computed(() => categories.value.find(({ slug }) => slug === category.value))
const heading = computed(() => activeCategory.value?.name ?? 'Artykuły')

useSeoMeta({
  title: heading,
  description: () =>
    activeCategory.value
      ? `Artykuły lekarzy w dziale ${activeCategory.value.name}. Każdy przeszedł recenzję.`
      : 'Artykuły o zdrowiu pisane przez lekarzy. Każdy przeszedł recenzję przed publikacją.',
  ogTitle: heading,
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
        <p v-if="articles" class="mt-3 text-base text-muted">
          {{ pluralize(articles.total, ['artykuł', 'artykuły', 'artykułów']) }}, każdy po recenzji
        </p>
      </div>

      <div v-if="error" class="flex flex-wrap items-center gap-4 pt-8">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          Nie udało się wczytać artykułów.
        </p>
        <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <template v-else-if="articles">
        <ol v-if="articles.items.length" class="divide-y divide-default">
          <li v-for="article in articles.items" :key="article.slug" class="py-6">
            <ArticleTeaser :article="article" :level="2" :show-category="!activeCategory" />
          </li>
        </ol>
        <div v-else class="pt-8">
          <p class="text-lg text-muted">
            {{
              page > 1
                ? 'Na tej stronie nie ma już artykułów.'
                : activeCategory
                  ? 'W tym dziale nie ma jeszcze artykułów.'
                  : 'Nie ma jeszcze opublikowanych artykułów.'
            }}
          </p>
          <UButton
            v-if="page > 1 || category"
            to="/articles"
            label="Wszystkie artykuły"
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
        Działy
      </h2>
      <ul
        class="mt-3 flex flex-wrap gap-2 lg:block lg:divide-y lg:divide-default lg:border-y lg:border-default"
      >
        <li>
          <NuxtLink
            to="/articles"
            :class="[sectionLink, sectionState(!category)]"
            :aria-current="!category ? 'page' : undefined"
          >
            Wszystkie
          </NuxtLink>
        </li>
        <li v-for="item in categories" :key="item.slug">
          <NuxtLink
            :to="{ path: '/articles', query: { category: item.slug } }"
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
