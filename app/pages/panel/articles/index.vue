<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'
import type { ArticleStatus } from '#shared/utils/article-workflow'

definePageMeta({ layout: 'panel', roles: ['doctor'] })
const { d, t } = useI18n()
useSeoMeta({ title: () => t('doctorArticles.title'), robots: 'noindex, nofollow' })

const toast = useToast()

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

const tabs = computed<TabsItem[]>(() => [
  { label: t('common.all'), value: 'all', badge: articles.value.length },
  ...ARTICLE_STATUS_TABS.map((status) => ({
    label: t(`articleStatusGroup.${status}`),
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
    ? t('article.publishedOn', { date: d(new Date(article.publishedAt), 'date') })
    : t('doctorArticles.updatedOn', { date: d(new Date(article.updatedAt), 'date') })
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
    toast.add({
      title: t('doctorArticles.submitted'),
      description: article.title,
      icon: 'i-lucide-check',
    })
  } catch (failure) {
    const conflict = isConflict(failure)
    toast.add({
      title: conflict ? t('doctorArticles.statusChanged') : t('doctorArticles.submitFailed'),
      description: conflict ? t('common.listRefreshed') : t('common.tryAgainLater'),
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
    toast.add({
      title: t('doctorArticles.draftDeleted'),
      description: article.title,
      icon: 'i-lucide-check',
    })
  } catch (failure) {
    const conflict = isConflict(failure)
    toast.add({
      title: conflict ? t('doctorArticles.statusChanged') : t('doctorArticles.deleteDraftFailed'),
      description: conflict ? t('common.listRefreshed') : t('common.tryAgainLater'),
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
  const { title } = article
  return action === 'submit'
    ? {
        title: t('doctorArticles.confirmSubmitTitle'),
        description: t('doctorArticles.confirmSubmitDescription', { title }),
        button: { label: t('doctorArticles.submit'), icon: 'i-lucide-send' },
        run: () => submitArticle(article),
      }
    : {
        title: t('doctorArticles.confirmDeleteTitle'),
        description: t('doctorArticles.confirmDeleteDescription', { title }),
        button: {
          label: t('doctorArticles.deleteDraft'),
          icon: 'i-lucide-trash-2',
          color: 'error' as const,
        },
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
      <UDashboardNavbar :title="$t('doctorArticles.title')" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton
            to="/panel/articles/new"
            :label="$t('doctorArticles.new')"
            icon="i-lucide-plus"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div class="mx-auto w-full max-w-4xl">
        <div v-if="error" class="flex flex-wrap items-center gap-4">
          <p class="flex items-center gap-2 text-error">
            <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
            {{ $t('common.articlesLoadFailed') }}
          </p>
          <UButton
            :label="$t('common.retry')"
            color="neutral"
            variant="outline"
            @click="refresh()"
          />
        </div>

        <template v-else>
          <UTabs
            v-model="filter"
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

          <p v-if="!articles.length" class="py-8 text-toned">{{ $t('doctorArticles.empty') }}</p>
          <p v-else-if="!visible.length" class="py-8 text-toned">
            {{ $t('doctorArticles.emptyGroup') }}
          </p>

          <ul v-else :aria-label="$t('articles.title')" class="divide-y divide-default">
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
                  <p class="font-medium text-highlighted">{{ $t('common.reviewerNotes') }}</p>
                  <p class="mt-1 whitespace-pre-line text-toned">
                    {{ article.lastReview.comment }}
                  </p>
                </div>
              </div>

              <div class="flex shrink-0 items-center gap-2">
                <UButton
                  v-if="canSubmit(article)"
                  :label="$t('doctorArticles.submit')"
                  icon="i-lucide-send"
                  color="neutral"
                  variant="outline"
                  @click="ask('submit', article)"
                />
                <UTooltip
                  v-if="article.status === 'draft'"
                  :text="$t('doctorArticles.deleteDraft')"
                >
                  <UButton
                    icon="i-lucide-trash-2"
                    color="neutral"
                    variant="ghost"
                    :aria-label="$t('doctorArticles.deleteDraft')"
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
              :label="$t('common.cancel')"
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
