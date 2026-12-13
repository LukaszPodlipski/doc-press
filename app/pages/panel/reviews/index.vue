<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

definePageMeta({ layout: 'panel', roles: ['reviewer'] })
const { d, t } = useI18n()
useSeoMeta({ title: () => t('reviews.title'), robots: 'noindex, nofollow' })

const formatDate = (value: string) => d(new Date(value), 'date')

const [
  { data: queue, error: queueError, refresh: refreshQueue },
  { data: history, error: historyError, refresh: refreshHistory },
] = await Promise.all([
  useFetch('/api/panel/reviews', { key: 'review-queue', default: () => [] }),
  useFetch('/api/panel/review-history', { key: 'review-history', default: () => [] }),
])

const route = useRoute()
const tab = computed({
  get: () => (route.query.tab === 'reviewed' ? 'reviewed' : 'queue'),
  set: (value) =>
    navigateTo({ query: value === 'reviewed' ? { tab: value } : {} }, { replace: true }),
})

const tabs = computed<TabsItem[]>(() => [
  { label: t('reviews.queueTab'), value: 'queue', badge: queue.value.length },
  { label: t('reviews.reviewedTab'), value: 'reviewed', badge: history.value.length },
])

const error = computed(() => (tab.value === 'queue' ? queueError.value : historyError.value))
const refresh = () => (tab.value === 'queue' ? refreshQueue() : refreshHistory())

const decisionColors = { approved: 'success', rejected: 'error' } as const
</script>

<template>
  <UDashboardPanel id="review-queue">
    <template #header>
      <UDashboardNavbar :title="$t('reviews.title')" :ui="{ title: 'font-serif text-xl' }" />
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-4xl">
        <UTabs
          v-model="tab"
          :items="tabs"
          :content="false"
          variant="link"
          :ui="{
            root: 'border-b border-default',
            list: 'overflow-x-auto',
            indicator: 'bottom-0 h-0.5',
            trigger: 'flex-none cursor-pointer text-base',
          }"
        />

        <div v-if="error" class="flex flex-wrap items-center gap-4 py-8">
          <p class="flex items-center gap-2 text-error">
            <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
            {{ $t('common.listLoadFailed') }}
          </p>
          <UButton
            :label="$t('common.retry')"
            color="neutral"
            variant="outline"
            @click="refresh()"
          />
        </div>

        <template v-else-if="tab === 'queue'">
          <p v-if="!queue.length" class="py-8 text-toned">
            {{ $t('reviews.queueEmpty') }}
          </p>

          <ul v-else :aria-label="$t('reviews.queueLabel')" class="divide-y divide-default">
            <li v-for="article in queue" :key="article.id" class="py-5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span class="text-sm text-muted">{{
                  $t('reviews.submittedOn', { date: formatDate(article.updatedAt) })
                }}</span>
                <UBadge
                  v-if="article.resubmitted"
                  :label="$t('reviews.resubmitted')"
                  color="neutral"
                  variant="subtle"
                />
              </div>
              <h2
                class="mt-2 font-serif text-xl leading-snug font-semibold text-balance wrap-break-word text-highlighted"
              >
                <NuxtLink :to="`/panel/reviews/${article.id}`" class="rounded-xs hover:underline">
                  {{ bindShortWords(article.title) }}
                </NuxtLink>
              </h2>
              <p class="mt-1 text-muted">
                {{ doctorName(article.doctor) }} · {{ article.category.name }}
              </p>
            </li>
          </ul>
        </template>

        <template v-else>
          <p v-if="!history.length" class="py-8 text-toned">
            {{ $t('reviews.historyEmpty') }}
          </p>

          <ul v-else :aria-label="$t('reviews.historyLabel')" class="divide-y divide-default">
            <li v-for="review in history" :key="review.id" class="py-5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <UBadge
                  :label="$t(`reviews.${review.decision}`)"
                  :color="decisionColors[review.decision]"
                  variant="subtle"
                />
                <span class="text-sm text-muted">{{ formatDate(review.createdAt) }}</span>
              </div>
              <h2
                class="mt-2 font-serif text-xl leading-snug font-semibold text-balance wrap-break-word text-highlighted"
              >
                <NuxtLink
                  v-if="review.article.status === 'published'"
                  :to="`/articles/${review.article.slug}`"
                  class="rounded-xs hover:underline"
                >
                  {{ bindShortWords(review.article.title) }}
                </NuxtLink>
                <template v-else>{{ bindShortWords(review.article.title) }}</template>
              </h2>
              <p class="mt-1 text-muted">
                {{ doctorName(review.article.doctor) }} · {{ review.article.category.name }}
              </p>
              <p
                v-if="review.comment"
                class="mt-3 border-l-2 border-default pl-4 whitespace-pre-line text-toned"
              >
                {{ review.comment }}
              </p>
            </li>
          </ul>
        </template>
      </div>
    </template>
  </UDashboardPanel>
</template>
