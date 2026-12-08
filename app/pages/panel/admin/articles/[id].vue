<script setup lang="ts">
definePageMeta({ layout: 'panel', roles: ['admin'] })

const id = useRoute().params.id as string
const toast = useToast()
const { d } = useI18n()

const {
  data: article,
  error,
  refresh,
} = await useFetch(`/api/panel/admin/articles/${id}`, {
  key: `admin-article-${id}`,
})

useSeoMeta({ title: () => article.value?.title ?? 'Artykuł', robots: 'noindex, nofollow' })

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
    ? 'Masz niezapisane zmiany'
    : `Zapisano ${d(new Date(article.value.updatedAt), 'dateTime')}`
})

const notice = computed(() => {
  switch (article.value?.status) {
    case 'published':
      return {
        title: 'Artykuł jest opublikowany',
        description: 'Zapisane zmiany zostaną automatycznie opublikowane.',
        color: 'warning' as const,
      }
    case 'in_review':
      return {
        title: 'Artykuł czeka na recenzję',
        description:
          'Recenzent zobaczy wersję z Twoimi zmianami. Możesz też zrecenzować go od razu.',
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
    toast.add({ title: 'Zapisano zmiany', icon: 'i-lucide-check' })
  } catch {
    toast.add({
      title: 'Nie udało się zapisać zmian',
      description: 'Spróbuj ponownie za chwilę.',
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
      title: 'Usunięto artykuł',
      description: article.value?.title,
      icon: 'i-lucide-check',
    })
    await navigateTo('/panel/admin/articles')
  } catch {
    toast.add({
      title: 'Nie udało się usunąć artykułu',
      description: 'Spróbuj ponownie za chwilę.',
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
        title="Edycja artykułu"
        :ui="{ title: 'font-serif text-xl max-sm:sr-only' }"
      >
        <template #leading>
          <UButton
            to="/panel/admin/articles"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            aria-label="Wróć do listy artykułów"
          />
        </template>
        <template v-if="article" #right>
          <UButton
            v-if="article.status === 'in_review'"
            :to="`/panel/reviews/${id}`"
            icon="i-lucide-clipboard-check"
            color="neutral"
            variant="outline"
            aria-label="Recenzuj"
          >
            <span class="max-sm:sr-only">Recenzuj</span>
          </UButton>
          <UButton
            v-if="article.status === 'published'"
            :to="`/articles/${article.slug}`"
            target="_blank"
            icon="i-lucide-external-link"
            color="neutral"
            variant="outline"
            aria-label="Widok publiczny"
          >
            <span class="max-sm:sr-only">Widok publiczny</span>
          </UButton>
          <UButton
            icon="i-lucide-trash-2"
            color="error"
            variant="outline"
            aria-label="Usuń"
            @click="deleteOpen = true"
          >
            <span class="max-sm:sr-only">Usuń</span>
          </UButton>
          <UButton label="Zapisz" icon="i-lucide-save" :loading="saving" @click="saveArticle" />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error || !article" class="flex flex-wrap items-center gap-4 p-4 sm:p-6">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{
            error?.statusCode === 404
              ? 'Nie znaleziono artykułu.'
              : 'Nie udało się wczytać artykułu.'
          }}
        </p>
        <UButton
          to="/panel/admin/articles"
          label="Wróć do listy"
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
          Autor: <span class="text-highlighted">{{ doctorName(article.doctor) }}</span>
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
          <p class="font-medium text-highlighted">Uwagi recenzenta</p>
          <p class="mt-1 whitespace-pre-line text-toned">{{ rejection.comment }}</p>
        </div>
      </ArticleForm>

      <UModal
        v-model:open="deleteOpen"
        title="Usunąć artykuł?"
        :description="deleteDescription"
        :dismissible="!deleting"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              label="Anuluj"
              color="neutral"
              variant="ghost"
              :disabled="deleting"
              @click="close"
            />
            <UButton
              label="Usuń artykuł"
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
