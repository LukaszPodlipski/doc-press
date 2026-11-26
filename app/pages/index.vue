<script setup lang="ts">
import { DEFAULT_LANDING } from '#shared/schemas/landing'

const [{ data: landing }, { data: latestArticles }, { data: categories }, { data: doctors }] =
  await Promise.all([
    useFetch('/api/landing', { key: 'landing', default: () => DEFAULT_LANDING }),
    useFetch('/api/articles', { key: 'landing-articles', query: { limit: 5 } }),
    useFetch('/api/categories', { key: 'public-categories', default: () => [] }),
    useFetch('/api/doctors', { key: 'public-doctors', default: () => [] }),
  ])

useSeoMeta({
  titleTemplate: '%s',
  title: () => `DocPress · ${landing.value.title}`,
  description: () => landing.value.description,
  ogTitle: () => landing.value.title,
  ogDescription: () => landing.value.description,
})

const titleSize = computed(() => landingTitleSize(landing.value.title))

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })

const featured = computed(() => latestArticles.value?.items[0])
const latest = computed(() => latestArticles.value?.items.slice(1) ?? [])
const featuredDoctors = computed(() =>
  doctors.value.filter(({ articleCount }) => articleCount > 0).slice(0, 6),
)

const query = ref('')

function search() {
  const q = query.value.trim()
  navigateTo({ path: '/articles', query: q ? { q } : undefined })
}
</script>

<template>
  <div>
    <section class="border-b border-default">
      <UContainer class="grid gap-10 py-12 sm:py-16 lg:grid-cols-12 lg:gap-16 lg:pt-12 lg:pb-14">
        <div class="lg:col-span-8">
          <h1
            class="font-serif font-semibold leading-[1.04] tracking-[-0.02em] text-balance text-highlighted"
            :class="titleSize"
          >
            {{ bindShortWords(landing.title) }}
          </h1>
          <p class="mt-5 max-w-2xl text-lg text-pretty text-toned sm:text-xl">
            {{ landing.description }}
          </p>

          <form
            role="search"
            action="/articles"
            method="get"
            class="mt-10 max-w-2xl"
            @submit.prevent="search"
          >
            <label for="landing-search" class="mb-2.5 block text-base font-medium text-highlighted">
              Co cię niepokoi?
            </label>
            <UFieldGroup size="xl" class="w-full">
              <UInput
                id="landing-search"
                v-model="query"
                name="q"
                type="search"
                icon="i-lucide-search"
                placeholder="Np. ciśnienie, gorączka"
                autocomplete="off"
                class="min-w-0 flex-1"
                :ui="{ base: 'h-14 text-base' }"
              />
              <UButton type="submit" label="Szukaj" class="h-14 px-6 text-base" />
            </UFieldGroup>
            <p class="mt-3 flex gap-2 text-sm text-muted">
              <UIcon name="i-lucide-info" class="mt-0.5 size-4 shrink-0" />
              Artykuły mają charakter edukacyjny i nie zastępują wizyty u lekarza.
            </p>
          </form>
        </div>

        <nav aria-labelledby="sections-heading" class="lg:col-span-4 lg:self-end">
          <h2 id="sections-heading" class="font-serif text-2xl font-semibold text-highlighted">
            Działy
          </h2>
          <ul
            class="mt-3 flex flex-wrap gap-2 lg:block lg:divide-y lg:divide-default lg:border-y lg:border-default"
          >
            <li v-for="category in categories" :key="category.slug">
              <NuxtLink
                :to="{ path: '/articles', query: { category: category.slug } }"
                class="group flex min-h-11 items-center justify-between gap-4 rounded-full border border-default px-4 text-base text-default transition-colors hover:border-primary hover:text-primary lg:min-h-12 lg:rounded-none lg:border-0 lg:px-0"
              >
                {{ category.name }}
                <UIcon
                  name="i-lucide-arrow-right"
                  class="hidden size-4 shrink-0 text-dimmed transition group-hover:translate-x-0.5 group-hover:text-primary lg:block"
                />
              </NuxtLink>
            </li>
          </ul>
        </nav>
      </UContainer>
    </section>

    <section aria-labelledby="latest-heading">
      <UContainer class="py-12 lg:pt-8 lg:pb-20">
        <div class="flex items-baseline justify-between gap-4 border-b border-default pb-4">
          <h2
            id="latest-heading"
            class="font-serif text-3xl font-semibold text-highlighted sm:text-4xl"
          >
            Najnowsze artykuły
          </h2>
          <NuxtLink
            to="/articles"
            class="inline-flex shrink-0 items-center gap-1 text-base font-medium text-primary hover:underline"
          >
            Wszystkie
            <UIcon name="i-lucide-arrow-right" class="size-4" />
          </NuxtLink>
        </div>

        <div v-if="featured" class="grid gap-y-12 pt-6 lg:grid-cols-12 lg:gap-x-0">
          <article class="lg:col-span-7 lg:pe-14">
            <h3
              class="font-serif text-3xl leading-[1.1] font-semibold tracking-[-0.015em] text-balance text-highlighted sm:text-4xl lg:text-[2.75rem]"
            >
              <NuxtLink
                :to="`/articles/${featured.slug}`"
                class="decoration-primary/40 hover:underline"
              >
                {{ bindShortWords(featured.title) }}
              </NuxtLink>
            </h3>
            <p class="mt-3 max-w-xl text-lg text-pretty text-toned">{{ featured.excerpt }}</p>
            <NuxtLink
              :to="`/doctors/${featured.doctor.id}`"
              class="mt-5 inline-flex flex-wrap items-center gap-5 rounded-md"
            >
              <DoctorAvatar :doctor="featured.doctor" size="3xl" />
              <DoctorStamp :doctor="featured.doctor" size="md" press />
            </NuxtLink>
            <p class="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              <NuxtLink
                :to="{ path: '/articles', query: { category: featured.category.slug } }"
                class="font-medium text-default hover:text-primary"
              >
                {{ featured.category.name }}
              </NuxtLink>
              <time :datetime="featured.publishedAt">{{
                dateFormat.format(new Date(featured.publishedAt))
              }}</time>
            </p>
          </article>

          <ol
            class="divide-y divide-default lg:col-span-5 lg:border-s lg:border-default lg:ps-14 lg:[&>li:first-child]:pt-0"
          >
            <li v-for="article in latest" :key="article.slug" class="py-5">
              <ArticleTeaser :article="article" />
            </li>
          </ol>
        </div>

        <p v-else class="pt-10 text-lg text-muted">Nie ma jeszcze opublikowanych artykułów.</p>
      </UContainer>
    </section>

    <section
      v-if="featuredDoctors.length"
      id="doctors"
      aria-labelledby="doctors-heading"
      class="scroll-mt-(--ui-header-height) border-t border-default bg-muted"
    >
      <UContainer class="grid gap-12 py-14 lg:grid-cols-12 lg:gap-16 lg:py-20">
        <div class="lg:col-span-4">
          <h2
            id="doctors-heading"
            class="font-serif text-3xl font-semibold text-highlighted sm:text-4xl"
          >
            Nasi lekarze
          </h2>
          <p class="mt-4 max-w-sm text-base text-pretty text-toned">
            Piszą tu wyłącznie lekarze. Na pieczątce przy nazwisku jest numer prawa wykonywania
            zawodu (PWZ). Zanim artykuł się ukaże, czyta go recenzent.
          </p>
          <NuxtLink
            to="/doctors"
            class="mt-6 inline-flex items-center gap-1 text-base font-medium text-primary hover:underline"
          >
            Wszyscy lekarze
            <UIcon name="i-lucide-arrow-right" class="size-4" />
          </NuxtLink>
        </div>

        <ul class="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:col-span-8">
          <li v-for="(doctor, index) in featuredDoctors" :key="doctor.id">
            <NuxtLink :to="`/doctors/${doctor.id}`" class="flex items-center gap-5 rounded-md">
              <DoctorAvatar :doctor="doctor" size="2xl" />
              <DoctorStamp :doctor="doctor" :tilt="index % 2 ? 0.8 : -1.2" class="min-w-52" />
            </NuxtLink>
          </li>
        </ul>
      </UContainer>
    </section>
  </div>
</template>
