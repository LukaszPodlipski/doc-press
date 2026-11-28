<script setup lang="ts">
definePageMeta({ layout: 'panel', roles: ['doctor'] })

const id = useRoute().params.id as string
const toast = useToast()
const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeStyle: 'short' })

const {
  data: article,
  error,
  refresh,
} = await useFetch(`/api/panel/articles/${id}`, {
  key: `own-article-${id}`,
})

useSeoMeta({ title: () => article.value?.title ?? 'Artykuł', robots: 'noindex, nofollow' })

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
      return 'Oczekiwanie na decyzję recenzenta. Edycja artykułu jest niemożliwa.'
    case 'published':
      return 'Opublikowanego artykułu nie można już edytować.'
    default:
      return dirty.value
        ? 'Masz niezapisane zmiany'
        : `Zapisano ${dateFormat.format(new Date(article.value.updatedAt))}`
  }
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
    title: conflict ? 'Status artykułu właśnie się zmienił' : title,
    description: conflict
      ? 'Odśwież stronę, aby zobaczyć aktualny stan.'
      : 'Spróbuj ponownie za chwilę.',
    color: 'error',
    icon: 'i-lucide-circle-alert',
  })
}

async function saveArticle() {
  busy.value = 'save'
  try {
    if (await persist()) toast.add({ title: 'Zapisano zmiany', icon: 'i-lucide-check' })
  } catch (failure) {
    showFailure(failure, 'Nie udało się zapisać zmian')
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
      title: 'Wysłano do recenzji',
      description: state.value.title,
      icon: 'i-lucide-check',
    })
    await navigateTo('/panel/articles')
  } catch (failure) {
    showFailure(failure, 'Nie udało się wysłać artykułu')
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
        :title="editable ? 'Edycja artykułu' : 'Podgląd artykułu'"
        :ui="{ title: 'font-serif text-xl max-sm:sr-only' }"
      >
        <template #leading>
          <UButton
            to="/panel/articles"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            aria-label="Wróć do listy artykułów"
          />
        </template>
        <template v-if="editable" #right>
          <UButton
            icon="i-lucide-save"
            color="neutral"
            variant="outline"
            aria-label="Zapisz"
            :loading="busy === 'save'"
            :disabled="!!busy"
            @click="saveArticle"
          >
            <span class="max-sm:sr-only">Zapisz</span>
          </UButton>
          <UButton
            label="Wyślij do recenzji"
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
          {{
            error?.statusCode === 404
              ? 'Nie znaleziono artykułu.'
              : 'Nie udało się wczytać artykułu.'
          }}
        </p>
        <UButton to="/panel/articles" label="Wróć do listy" color="neutral" variant="outline" />
      </div>

      <ArticleForm v-else-if="editable" ref="form" v-model="state">
        <div class="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <ArticleStatusBadge :status="article.status" />
          <span class="text-sm text-muted">{{ statusNote }}</span>
        </div>

        <div v-if="rejection?.comment" class="mb-8 border-l-2 border-error pl-4">
          <p class="font-medium text-highlighted">Uwagi recenzenta</p>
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
        title="Wysłać artykuł do recenzji?"
        :description="`„${state.title}” trafi do recenzenta. Do czasu jego decyzji artykułu nie da się edytować.${dirty ? ' Niezapisane zmiany zostaną najpierw zapisane.' : ''}`"
        :dismissible="!busy"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              label="Anuluj"
              color="neutral"
              variant="ghost"
              :disabled="!!busy"
              @click="close"
            />
            <UButton
              label="Wyślij do recenzji"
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
