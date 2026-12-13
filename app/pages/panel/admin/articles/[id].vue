<script setup lang="ts">
definePageMeta({ layout: 'panel', roles: ['admin'] })

const id = useRoute().params.id as string
const toast = useToast()
const { d, t } = useI18n()
const { articleDeleteWarning } = useDeleteWarnings()

const {
  data: article,
  error,
  refresh,
} = await useFetch(`/api/panel/admin/articles/${id}`, {
  key: `admin-article-${id}`,
})

useSeoMeta({ title: () => article.value?.title ?? t('article.title'), robots: 'noindex, nofollow' })

const state = ref(article.value ? toArticleForm(article.value) : emptyArticleForm())
const form = useTemplateRef('form')
const { dirty, snapshot, markSaved } = useUnsavedChanges(() => state.value)
const saving = ref(false)

const rejection = computed(() =>
  article.value?.status === 'rejected' ? article.value.reviews.at(-1) : undefined,
)

const statusNote = computed(() => {
  if (!article.value) return ''
  return dirty.value
    ? t('article.unsaved')
    : t('article.savedAt', { date: d(new Date(article.value.updatedAt), 'dateTime') })
})

const notice = computed(() => {
  switch (article.value?.status) {
    case 'published':
      return {
        title: t('adminArticles.publishedNoticeTitle'),
        description: t('adminArticles.publishedNoticeDescription'),
        color: 'warning' as const,
      }
    case 'in_review':
      return {
        title: t('adminArticles.inReviewNoticeTitle'),
        description: t('adminArticles.inReviewNoticeDescription'),
        color: 'neutral' as const,
      }
    default:
      return undefined
  }
})

async function saveArticle() {
  const input = await form.value?.validate()
  if (!input) return
  const sent = snapshot()
  saving.value = true
  try {
    await $fetch(`/api/panel/admin/articles/${id}`, { method: 'PUT', body: input })
    markSaved(sent)
    await refresh()
    toast.add({ title: t('article.saved'), icon: 'i-lucide-check' })
  } catch {
    toast.add({
      title: t('article.saveFailed'),
      description: t('common.tryAgainLater'),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    saving.value = false
  }
}

const deleteOpen = ref(false)
const deleting = ref(false)

const deleteDescription = computed(() =>
  article.value
    ? articleDeleteWarning({ ...article.value, reviewed: article.value.reviews.length > 0 })
    : '',
)

async function deleteArticle() {
  deleting.value = true
  try {
    await $fetch(`/api/panel/admin/articles/${id}`, { method: 'DELETE' })
    markSaved()
    toast.add({
      title: t('article.deleted'),
      description: article.value?.title,
      icon: 'i-lucide-check',
    })
    await navigateTo('/panel/admin/articles')
  } catch {
    toast.add({
      title: t('article.deleteFailed'),
      description: t('common.tryAgainLater'),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    deleting.value = false
    deleteOpen.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="admin-article-edit" :ui="{ body: 'gap-0 p-0 sm:p-0' }">
    <template #header>
      <UDashboardNavbar
        :title="$t('article.editTitle')"
        :ui="{ title: 'font-serif text-xl max-sm:sr-only' }"
      >
        <template #leading>
          <UButton
            to="/panel/admin/articles"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            :aria-label="$t('common.backToArticles')"
          />
        </template>
        <template v-if="article" #right>
          <UButton
            v-if="article.status === 'in_review'"
            :to="`/panel/reviews/${id}`"
            icon="i-lucide-clipboard-check"
            color="neutral"
            variant="outline"
            :aria-label="$t('common.review')"
          >
            <span class="max-sm:sr-only">{{ $t('common.review') }}</span>
          </UButton>
          <UButton
            v-if="article.status === 'published'"
            :to="`/articles/${article.slug}`"
            target="_blank"
            icon="i-lucide-external-link"
            color="neutral"
            variant="outline"
            :aria-label="$t('common.publicView')"
          >
            <span class="max-sm:sr-only">{{ $t('common.publicView') }}</span>
          </UButton>
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="outline"
            :aria-label="$t('common.delete')"
            @click="deleteOpen = true"
          >
            <span class="max-sm:sr-only">{{ $t('common.delete') }}</span>
          </UButton>
          <UButton
            :label="$t('common.save')"
            icon="i-lucide-save"
            :loading="saving"
            @click="saveArticle"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error || !article" class="flex flex-wrap items-center gap-4 p-4 sm:p-6">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{ error?.statusCode === 404 ? $t('article.notFound') : $t('common.articleLoadFailed') }}
        </p>
        <UButton
          to="/panel/admin/articles"
          :label="$t('common.backToList')"
          color="neutral"
          variant="outline"
        />
      </div>

      <ArticleForm v-else ref="form" v-model="state">
        <div class="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <ArticleStatusBadge :status="article.status" />
          <span class="text-sm text-muted">{{ statusNote }}</span>
        </div>
        <p class="mb-6 text-toned">
          <i18n-t keypath="article.authorLine" scope="global">
            <template #name>
              <span class="text-highlighted">{{ doctorName(article.doctor) }}</span>
            </template>
          </i18n-t>
        </p>

        <UAlert
          v-if="notice"
          :title="notice.title"
          :description="notice.description"
          :color="notice.color"
          variant="subtle"
          icon="i-lucide-info"
          class="mb-8"
        />

        <div v-if="rejection?.comment" class="mb-8 border-l-2 border-error pl-4">
          <p class="font-medium text-highlighted">{{ $t('common.reviewerNotes') }}</p>
          <p class="mt-1 whitespace-pre-line text-toned">{{ rejection.comment }}</p>
        </div>
      </ArticleForm>

      <UModal
        v-model:open="deleteOpen"
        :title="$t('article.deleteTitle')"
        :description="deleteDescription"
        :dismissible="!deleting"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              :label="$t('common.cancel')"
              color="neutral"
              variant="ghost"
              :disabled="deleting"
              @click="close"
            />
            <UButton
              :label="$t('article.deleteButton')"
              icon="i-lucide-trash-2"
              color="error"
              :loading="deleting"
              @click="deleteArticle"
            />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
