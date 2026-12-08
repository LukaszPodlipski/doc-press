<script setup lang="ts">
import type { DropdownMenuItem, SelectItem, TableColumn, TabsItem } from '@nuxt/ui'
import type { ArticleStatus } from '#shared/utils/article-workflow'

definePageMeta({ layout: 'panel', roles: ['admin'] })
useSeoMeta({ title: 'Artykuły', robots: 'noindex, nofollow' })

const { d, t } = useI18n()
const toast = useToast()

const PAGE_SIZE = 20

const {
  data: articles,
  error,
  refresh,
} = await useFetch('/api/panel/admin/articles', {
  key: 'admin-articles',
  default: () => [],
})

type Article = (typeof articles.value)[number]

const status = ref<'all' | ArticleStatus>('all')
const doctorId = ref('all')
const categoryId = ref('all')
const search = ref('')
const page = ref(1)

watch([status, doctorId, categoryId, search], () => {
  page.value = 1
})

function options(pick: (article: Article) => { id: string; label: string }, allLabel: string) {
  const unique = new Map(articles.value.map((article) => [pick(article).id, pick(article).label]))
  const sorted = [...unique].sort(([, a], [, b]) => a.localeCompare(b, 'pl'))
  return [
    { label: allLabel, value: 'all' },
    ...sorted.map(([value, label]) => ({ label, value })),
  ] satisfies SelectItem[]
}

const doctorOptions = computed(() =>
  options(({ doctor }) => ({ id: doctor.id, label: doctorName(doctor) }), 'Wszyscy lekarze'),
)
const categoryOptions = computed(() =>
  options(({ category }) => ({ id: category.id, label: category.name }), 'Wszystkie kategorie'),
)

const matching = computed(() => {
  const query = slugify(search.value)
  return articles.value.filter(
    (article) =>
      (doctorId.value === 'all' || article.doctor.id === doctorId.value) &&
      (categoryId.value === 'all' || article.category.id === categoryId.value) &&
      (!query || slugify(article.title).includes(query)),
  )
})

const tabs = computed<TabsItem[]>(() => [
  { label: 'Wszystkie', value: 'all', badge: matching.value.length },
  ...ARTICLE_STATUS_TABS.map((value) => ({
    label: t(`articleStatusGroup.${value}`),
    value,
    badge: matching.value.filter((article) => article.status === value).length,
  })),
])

const visible = computed(() =>
  status.value === 'all'
    ? matching.value
    : matching.value.filter((article) => article.status === status.value),
)
const pageRows = computed(() =>
  visible.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

const wideOnly = { class: { th: 'max-sm:hidden', td: 'max-sm:hidden' } }

const columns: TableColumn<Article>[] = [
  {
    accessorKey: 'title',
    header: 'Tytuł',
    meta: { class: { td: 'whitespace-normal sm:min-w-64' } },
  },
  { id: 'doctor', header: 'Autor', meta: wideOnly },
  { id: 'category', header: 'Kategoria', meta: wideOnly },
  { accessorKey: 'status', header: 'Status', meta: wideOnly },
  { accessorKey: 'updatedAt', header: 'Zmieniono', meta: wideOnly },
  { id: 'actions', meta: { class: { td: 'text-right' } } },
]

function primaryAction(article: Article): DropdownMenuItem | undefined {
  switch (article.status) {
    case 'in_review':
      return {
        label: 'Recenzuj',
        icon: 'i-lucide-clipboard-check',
        to: `/panel/reviews/${article.id}`,
      }
    case 'published':
      return {
        label: 'Widok publiczny',
        icon: 'i-lucide-external-link',
        to: `/articles/${article.slug}`,
        target: '_blank',
      }
    default:
      return undefined
  }
}

function rowActions(article: Article): DropdownMenuItem[][] {
  const remove: DropdownMenuItem = {
    label: 'Usuń',
    icon: 'i-lucide-trash-2',
    color: 'error',
    onSelect: () => askDelete(article),
  }
  const primary = primaryAction(article)
  return primary ? [[primary], [remove]] : [[remove]]
}

const deleting = ref<Article>()
const deleteOpen = ref(false)
const busy = ref(false)

function askDelete(article: Article) {
  deleting.value = article
  deleteOpen.value = true
}

async function deleteArticle(article: Article) {
  busy.value = true
  try {
    await $fetch(`/api/panel/admin/articles/${article.id}`, { method: 'DELETE' })
    toast.add({ title: 'Usunięto artykuł', description: article.title, icon: 'i-lucide-check' })
    deleteOpen.value = false
    await refresh()
  } catch {
    toast.add({
      title: 'Nie udało się usunąć artykułu',
      description: 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="admin-articles">
    <template #header>
      <UDashboardNavbar title="Artykuły" :ui="{ title: 'font-serif text-xl' }" />
    </template>

    <template #body>
      <div v-if="error" class="flex flex-wrap items-center gap-4">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          Nie udało się wczytać artykułów.
        </p>
        <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <template v-else>
        <div class="flex flex-wrap gap-3">
          <UInput
            v-model="search"
            icon="i-lucide-search"
            placeholder="Szukaj po tytule"
            aria-label="Szukaj po tytule"
            class="w-full sm:w-72"
          />
          <USelect
            v-model="doctorId"
            :items="doctorOptions"
            aria-label="Lekarz"
            class="w-full sm:w-64"
          />
          <USelect
            v-model="categoryId"
            :items="categoryOptions"
            aria-label="Kategoria"
            class="w-full sm:w-56"
          />
        </div>

        <UTabs
          v-model="status"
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

        <UTable
          :data="pageRows"
          :columns="columns"
          :empty="
            articles.length ? 'Żaden artykuł nie pasuje do filtrów.' : 'Nie ma jeszcze artykułów.'
          "
          aria-label="Artykuły"
          class="shrink-0"
          :ui="{ th: 'text-sm', td: 'text-sm text-toned' }"
        >
          <template #title-cell="{ row }">
            <NuxtLink
              :to="`/panel/admin/articles/${row.original.id}`"
              class="rounded-xs font-medium text-highlighted hover:underline"
            >
              {{ bindShortWords(row.original.title) }}
            </NuxtLink>
            <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 sm:hidden">
              <ArticleStatusBadge :status="row.original.status" />
              <span>{{ doctorName(row.original.doctor) }}</span>
            </div>
          </template>
          <template #doctor-cell="{ row }">{{ doctorName(row.original.doctor) }}</template>
          <template #category-cell="{ row }">{{ row.original.category.name }}</template>
          <template #status-cell="{ row }">
            <ArticleStatusBadge :status="row.original.status" />
          </template>
          <template #updatedAt-cell="{ row }">
            {{ d(new Date(row.original.updatedAt), 'shortDate') }}
          </template>
          <template #actions-header>
            <span class="sr-only">Akcje</span>
          </template>
          <template #actions-cell="{ row }">
            <UDropdownMenu :items="rowActions(row.original)" :content="{ align: 'end' }">
              <UButton
                icon="i-lucide-ellipsis"
                color="neutral"
                variant="ghost"
                :aria-label="`Akcje: ${row.original.title}`"
              />
            </UDropdownMenu>
          </template>
        </UTable>

        <UPagination
          v-if="visible.length > PAGE_SIZE"
          v-model:page="page"
          :total="visible.length"
          :items-per-page="PAGE_SIZE"
          class="self-center"
        />
      </template>

      <UModal
        v-model:open="deleteOpen"
        title="Usunąć artykuł?"
        :description="
          deleting
            ? articleDeleteWarning({ ...deleting, reviewed: deleting.lastReview !== null })
            : undefined
        "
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
            <UButton
              label="Usuń artykuł"
              icon="i-lucide-trash-2"
              color="error"
              :loading="busy"
              @click="deleting && deleteArticle(deleting)"
            />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
