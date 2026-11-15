<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'
import type { ArticleStatus } from '#shared/utils/article-workflow'

definePageMeta({ layout: 'panel', roles: ['doctor'] })
useSeoMeta({ title: 'Moje artykuły', robots: 'noindex, nofollow' })

const toast = useToast()
const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })

const {
  data: articles,
  error,
  refresh,
} = await useFetch('/api/panel/articles', {
  key: 'own-articles',
  default: () => [],
})

type Article = (typeof articles.value)[number]

const filter = ref<'all' | ArticleStatus>('all')
const tabLabels: Record<ArticleStatus, string> = {
  draft: 'Szkice',
  rejected: 'Do poprawy',
  in_review: 'W recenzji',
  published: 'Opublikowane',
}

const tabs = computed<TabsItem[]>(() => [
  { label: 'Wszystkie', value: 'all', badge: articles.value.length },
  ...(Object.keys(tabLabels) as ArticleStatus[]).map((status) => ({
    label: tabLabels[status],
    value: status,
    badge: articles.value.filter((article) => article.status === status).length,
  })),
])

const visible = computed(() =>
  filter.value === 'all'
    ? articles.value
    : articles.value.filter((article) => article.status === filter.value),
)

function dateLine(article: Article) {
  return article.publishedAt
    ? `Opublikowano ${dateFormat.format(new Date(article.publishedAt))}`
    : `Zmieniono ${dateFormat.format(new Date(article.updatedAt))}`
}

function canSubmit(article: Article) {
  return availableActions('doctor', article.status).includes('submit')
}

const pending = ref<{ action: 'submit' | 'delete'; article: Article }>()
const confirmOpen = ref(false)
const busy = ref(false)

function isConflict(failure: unknown) {
  return (failure as { statusCode?: number }).statusCode === 409
}

async function submitArticle(article: Article) {
  busy.value = true
  try {
    await $fetch(`/api/panel/articles/${article.id}/submit`, { method: 'POST' })
    toast.add({ title: 'Wysłano do recenzji', description: article.title, icon: 'i-lucide-check' })
  } catch (failure) {
    const conflict = isConflict(failure)
    toast.add({
      title: conflict ? 'Status artykułu właśnie się zmienił' : 'Nie udało się wysłać artykułu',
      description: conflict ? 'Lista została odświeżona.' : 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    busy.value = false
    confirmOpen.value = false
    await refresh()
  }
}

async function deleteDraft(article: Article) {
  busy.value = true
  try {
    await $fetch(`/api/panel/articles/${article.id}`, { method: 'DELETE' })
    toast.add({ title: 'Usunięto szkic', description: article.title, icon: 'i-lucide-check' })
  } catch (failure) {
    const conflict = isConflict(failure)
    toast.add({
      title: conflict ? 'Status artykułu właśnie się zmienił' : 'Nie udało się usunąć szkicu',
      description: conflict ? 'Lista została odświeżona.' : 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    busy.value = false
    confirmOpen.value = false
    await refresh()
  }
}

const confirmation = computed(() => {
  if (!pending.value) return undefined
  const { action, article } = pending.value
  const title = `„${article.title}”`
  return action === 'submit'
    ? {
        title: 'Wysłać artykuł do recenzji?',
        description: `${title} trafi do recenzenta. Do czasu jego decyzji artykułu nie da się edytować.`,
        button: { label: 'Wyślij do recenzji', icon: 'i-lucide-send' },
        run: () => submitArticle(article),
      }
    : {
        title: 'Usunąć szkic?',
        description: `${title} zostanie usunięty na stałe.`,
        button: { label: 'Usuń szkic', icon: 'i-lucide-trash-2', color: 'error' as const },
        run: () => deleteDraft(article),
      }
})

function ask(action: 'submit' | 'delete', article: Article) {
  pending.value = { action, article }
  confirmOpen.value = true
}
</script>

<template>
  <UDashboardPanel id="doctor-articles">
    <template #header>
      <UDashboardNavbar title="Moje artykuły" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton to="/panel/articles/new" label="Nowy artykuł" icon="i-lucide-plus" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-4xl">
        <div v-if="error" class="flex flex-wrap items-center gap-4">
          <p class="flex items-center gap-2 text-error">
            <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
            Nie udało się wczytać artykułów.
          </p>
          <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
        </div>

        <template v-else>
          <UTabs
            v-model="filter"
            :items="tabs"
            :content="false"
            variant="link"
            color="neutral"
            :ui="{
              root: 'border-b border-default',
              list: 'overflow-x-auto',
              trigger: 'flex-none text-base',
            }"
          />

          <p v-if="!articles.length" class="py-8 text-toned">Nie masz jeszcze żadnych artykułów.</p>
          <p v-else-if="!visible.length" class="py-8 text-toned">
            Nie masz artykułów w tej grupie.
          </p>

          <ul v-else aria-label="Artykuły" class="divide-y divide-default">
            <li
              v-for="article in visible"
              :key="article.id"
              class="flex flex-col gap-4 py-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <ArticleStatusBadge :status="article.status" />
                  <span class="text-sm text-muted">{{ dateLine(article) }}</span>
                </div>
                <h2
                  class="mt-2 font-serif text-xl leading-snug font-semibold text-balance break-words text-highlighted"
                >
                  <NuxtLink
                    :to="`/panel/articles/${article.id}`"
                    class="rounded-xs hover:underline"
                  >
                    {{ bindShortWords(article.title) }}
                  </NuxtLink>
                </h2>
                <p class="mt-1 text-muted">{{ article.category.name }}</p>

                <div
                  v-if="article.status === 'rejected' && article.lastReview?.comment"
                  class="mt-4 border-l-2 border-error pl-4"
                >
                  <p class="font-medium text-highlighted">Uwagi recenzenta</p>
                  <p class="mt-1 whitespace-pre-line text-toned">
                    {{ article.lastReview.comment }}
                  </p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <UButton
                  v-if="canSubmit(article)"
                  label="Wyślij do recenzji"
                  icon="i-lucide-send"
                  color="neutral"
                  variant="outline"
                  @click="ask('submit', article)"
                />
                <UTooltip v-if="article.status === 'draft'" text="Usuń szkic">
                  <UButton
                    icon="i-lucide-trash-2"
                    color="neutral"
                    variant="ghost"
                    aria-label="Usuń szkic"
                    @click="ask('delete', article)"
                  />
                </UTooltip>
              </div>
            </li>
          </ul>
        </template>
      </div>

      <UModal
        v-model:open="confirmOpen"
        :title="confirmation?.title"
        :description="confirmation?.description"
        :dismissible="!busy"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              label="Anuluj"
              color="neutral"
              variant="ghost"
              :disabled="busy"
              @click="close"
            />
            <UButton v-bind="confirmation?.button" :loading="busy" @click="confirmation?.run()" />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
