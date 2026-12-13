<script setup lang="ts">
definePageMeta({ layout: 'panel', roles: ['doctor'] })

const id = useRoute().params.id as string
const toast = useToast()
const { d, t } = useI18n()

const {
  data: article,
  error,
  refresh,
} = await useFetch(`/api/panel/articles/${id}`, {
  key: `own-article-${id}`,
})

useSeoMeta({
  title: () => article.value?.title ?? t('article.title'),
  robots: 'noindex, nofollow',
})

const state = ref(article.value ? toArticleForm(article.value) : emptyArticleForm())
const form = useTemplateRef('form')
const { dirty, snapshot, markSaved } = useUnsavedChanges(() => state.value)

const editable = computed(() => !!article.value && isEditable(article.value.status))
const rejection = computed(() =>
  article.value?.status === 'rejected' ? article.value.reviews.at(-1) : undefined,
)

const statusNote = computed(() => {
  if (!article.value) return ''
  switch (article.value.status) {
    case 'in_review':
      return t('doctorArticles.awaitingReview')
    case 'published':
      return t('doctorArticles.publishedLocked')
    default:
      return dirty.value
        ? t('article.unsaved')
        : t('article.savedAt', { date: d(new Date(article.value.updatedAt), 'dateTime') })
  }
})

const submitDescription = computed(() => {
  const description = t('doctorArticles.confirmSubmitDescription', { title: state.value.title })
  return dirty.value ? `${description} ${t('doctorArticles.unsavedWillBeSaved')}` : description
})

const busy = ref<'save' | 'submit'>()
const confirmOpen = ref(false)

async function persist() {
  const input = await form.value?.validate()
  if (!input) return false
  const sent = snapshot()
  await $fetch(`/api/panel/articles/${id}`, { method: 'PUT', body: input })
  markSaved(sent)
  await refresh()
  return true
}

function showFailure(failure: unknown, title: string) {
  const conflict = (failure as { statusCode?: number }).statusCode === 409
  toast.add({
    title: conflict ? t('doctorArticles.statusJustChanged') : title,
    description: conflict ? t('doctorArticles.refreshPage') : t('common.tryAgainLater'),
    color: 'error',
    icon: 'i-lucide-circle-alert',
  })
}

async function saveArticle() {
  busy.value = 'save'
  try {
    if (await persist()) toast.add({ title: t('article.saved'), icon: 'i-lucide-check' })
  } catch (failure) {
    showFailure(failure, t('article.saveFailed'))
  } finally {
    busy.value = undefined
  }
}

async function askSubmit() {
  if (await form.value?.validate()) confirmOpen.value = true
}

async function submitArticle() {
  busy.value = 'submit'
  try {
    if (dirty.value && !(await persist())) return
    await $fetch(`/api/panel/articles/${id}/submit`, { method: 'POST' })
    toast.add({
      title: t('doctorArticles.submitted'),
      description: state.value.title,
      icon: 'i-lucide-check',
    })
    await navigateTo('/panel/articles')
  } catch (failure) {
    showFailure(failure, t('doctorArticles.submitFailed'))
  } finally {
    busy.value = undefined
    confirmOpen.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="article-edit" :ui="{ body: 'gap-0 p-0 sm:p-0' }">
    <template #header>
      <UDashboardNavbar
        :title="editable ? $t('article.editTitle') : $t('doctorArticles.previewTitle')"
        :ui="{ title: 'font-serif text-xl max-sm:sr-only' }"
      >
        <template #leading>
          <UButton
            to="/panel/articles"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            :aria-label="$t('common.backToArticles')"
          />
        </template>
        <template v-if="editable" #right>
          <UButton
            icon="i-lucide-save"
            color="neutral"
            variant="outline"
            :aria-label="$t('common.save')"
            :loading="busy === 'save'"
            :disabled="!!busy"
            @click="saveArticle"
          >
            <span class="max-sm:sr-only">{{ $t('common.save') }}</span>
          </UButton>
          <UButton
            :label="$t('doctorArticles.submit')"
            icon="i-lucide-send"
            :disabled="!!busy"
            @click="askSubmit"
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
          to="/panel/articles"
          :label="$t('common.backToList')"
          color="neutral"
          variant="outline"
        />
      </div>

      <ArticleForm v-else-if="editable" ref="form" v-model="state">
        <div class="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <ArticleStatusBadge :status="article.status" />
          <span class="text-sm text-muted">{{ statusNote }}</span>
        </div>

        <div v-if="rejection?.comment" class="mb-8 border-l-2 border-error pl-4">
          <p class="font-medium text-highlighted">{{ $t('common.reviewerNotes') }}</p>
          <p class="mt-1 whitespace-pre-line text-toned">{{ rejection.comment }}</p>
        </div>
      </ArticleForm>

      <ArticlePreview v-else :article="article">
        <div class="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <ArticleStatusBadge :status="article.status" />
          <span class="text-sm text-muted">{{ statusNote }}</span>
        </div>
      </ArticlePreview>

      <UModal
        v-model:open="confirmOpen"
        :title="$t('doctorArticles.confirmSubmitTitle')"
        :description="submitDescription"
        :dismissible="!busy"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              :label="$t('common.cancel')"
              color="neutral"
              variant="ghost"
              :disabled="!!busy"
              @click="close"
            />
            <UButton
              :label="$t('doctorArticles.submit')"
              icon="i-lucide-send"
              :loading="busy === 'submit'"
              @click="submitArticle"
            />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
