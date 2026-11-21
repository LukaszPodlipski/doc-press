<script setup lang="ts">
definePageMeta({ layout: 'panel', roles: ['reviewer', 'admin'] })
useSeoMeta({ title: 'Do recenzji', robots: 'noindex, nofollow' })

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })

const {
  data: queue,
  error,
  refresh,
} = await useFetch('/api/panel/reviews', {
  key: 'review-queue',
  default: () => [],
})
</script>

<template>
  <UDashboardPanel id="review-queue">
    <template #header>
      <UDashboardNavbar title="Do recenzji" :ui="{ title: 'font-serif text-xl' }" />
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-4xl">
        <div v-if="error" class="flex flex-wrap items-center gap-4">
          <p class="flex items-center gap-2 text-error">
            <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
            Nie udało się wczytać listy.
          </p>
          <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
        </div>

        <template v-else>
          <p class="border-b border-default pb-4 text-toned">
            {{
              queue.length
                ? 'Najdłużej czekające artykuły są na górze.'
                : 'Żaden artykuł nie czeka teraz na recenzję.'
            }}
          </p>

          <ul v-if="queue.length" aria-label="Artykuły do recenzji" class="divide-y divide-default">
            <li v-for="article in queue" :key="article.id" class="py-5">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span class="text-sm text-muted">
                  Wysłano {{ dateFormat.format(new Date(article.updatedAt)) }}
                </span>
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
      </div>
    </template>
  </UDashboardPanel>
</template>
