<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

definePageMeta({ layout: 'panel', roles: ['reviewer'] })
useSeoMeta({ title: 'Recenzje', robots: 'noindex, nofollow' })

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })
const formatDate = (value: string) => dateFormat.format(new Date(value))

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
  { label: 'Do recenzji', value: 'queue', badge: queue.value.length },
  { label: 'Zrecenzowane', value: 'reviewed', badge: history.value.length },
])

const error = computed(() => (tab.value === 'queue' ? queueError.value : historyError.value))
const refresh = () => (tab.value === 'queue' ? refreshQueue() : refreshHistory())

const decisions = {
  approved: { label: 'Zatwierdzono', color: 'success' },
  rejected: { label: 'Odrzucono', color: 'error' },
} as const
</script>

<template>
  <UDashboardPanel id="review-queue">
    <template #header>
      <UDashboardNavbar title="Recenzje" :ui="{ title: 'font-serif text-xl' }" />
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
            Nie udało się wczytać listy.
          </p>
          <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
        </div>

        <template v-else-if="tab === 'queue'">
          <p v-if="!queue.length" class="py-8 text-toned">
            Żaden artykuł nie czeka teraz na recenzję.
          </p>

          <ul v-else aria-label="Artykuły do recenzji" class="divide-y divide-default">
            <li v-for="article in queue" :key="article.id" class="py-5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span class="text-sm text-muted">Wysłano {{ formatDate(article.updatedAt) }}</span>
                <UBadge
                  v-if="article.resubmitted"
                  label="Poprawiony po odrzuceniu"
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
            Tu pojawią się artykuły, które ocenisz.
          </p>

          <ul v-else aria-label="Zrecenzowane artykuły" class="divide-y divide-default">
            <li v-for="review in history" :key="review.id" class="py-5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <UBadge
                  :label="decisions[review.decision].label"
                  :color="decisions[review.decision].color"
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
