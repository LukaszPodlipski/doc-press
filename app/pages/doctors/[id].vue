<script setup lang="ts">
import { PUBLIC_PAGE_SIZE } from '#shared/schemas/public'

const route = useRoute()
const { t } = useI18n()
const id = route.params.id as string
const page = computed(() => Math.max(1, Number(route.query.page) || 1))

const [{ data: doctor, error }, { data: articles }] = await Promise.all([
  useFetch(`/api/doctors/${id}`, { key: `doctor-${id}` }),
  useFetch('/api/articles', { key: `doctor-articles-${id}`, query: { doctor: id, page } }),
])

if (error.value || !doctor.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'Doctor not found',
    fatal: true,
  })
}

const fullName = computed(() => {
  const { title, name } = doctor.value!
  return title ? bindTitle(title, name) : name
})

const absoluteUrl = useAbsoluteUrl()
const description = computed(() =>
  t('doctorProfile.description', {
    name: fullName.value,
    specializations: doctor.value?.specializations.join(', '),
  }),
)
const photoUrl = computed(() => absoluteUrl(doctor.value?.photoUrl))

useSeoMeta({
  title: fullName,
  description,
  ogTitle: fullName,
  ogDescription: description,
  ogType: 'profile',
  ogImage: photoUrl,
  ogImageWidth: () => (photoUrl.value ? null : undefined),
  ogImageHeight: () => (photoUrl.value ? null : undefined),
  ogImageType: () => (photoUrl.value ? null : undefined),
  ogImageAlt: () => (photoUrl.value ? fullName.value : undefined),
  twitterCard: () => (photoUrl.value ? 'summary' : undefined),
})

const pageLink = (target: number) => ({ query: { page: target > 1 ? target : undefined } })
</script>

<template>
  <UContainer v-if="doctor" class="max-w-4xl py-10 sm:py-14">
    <header class="flex flex-col gap-8 border-b-3 border-double border-default pb-8 sm:flex-row">
      <DoctorAvatar :doctor="doctor" size="3xl" class="size-28 text-4xl" />
      <div class="min-w-0">
        <p class="text-base font-medium text-primary">
          {{ doctor.specializations.join(', ') }}
        </p>
        <h1
          class="mt-2 font-serif text-4xl leading-[1.08] font-semibold tracking-[-0.015em] text-balance wrap-break-word text-highlighted sm:text-5xl"
        >
          {{ fullName }}
        </h1>
        <DoctorStamp :doctor="doctor" size="md" press class="mt-6" />
        <p v-if="doctor.bio" class="mt-6 max-w-2xl text-lg text-pretty text-toned">
          {{ doctor.bio }}
        </p>
      </div>
    </header>

    <section aria-labelledby="doctor-articles-heading" class="pt-10">
      <h2
        id="doctor-articles-heading"
        class="font-serif text-2xl font-semibold text-highlighted sm:text-3xl"
      >
        {{ $t('doctorProfile.articles') }}
        <span v-if="doctor.articleCount" class="text-lg font-normal text-dimmed tabular-nums">
          {{ doctor.articleCount }}
        </span>
      </h2>

      <template v-if="articles?.items.length">
        <ol class="divide-y divide-default">
          <li v-for="article in articles.items" :key="article.slug" class="py-6">
            <ArticleTeaser :article="article" :level="3" show-category :show-author="false" />
          </li>
        </ol>
        <UPagination
          v-if="articles.total > PUBLIC_PAGE_SIZE"
          :page="page"
          :total="articles.total"
          :items-per-page="PUBLIC_PAGE_SIZE"
          :to="pageLink"
          class="mt-6"
        />
      </template>
      <p v-else class="pt-4 text-lg text-muted">
        {{ page > 1 ? $t('common.noMoreArticles') : $t('doctorProfile.noArticles') }}
      </p>
    </section>
  </UContainer>
</template>
