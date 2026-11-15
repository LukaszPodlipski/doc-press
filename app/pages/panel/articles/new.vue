<script setup lang="ts">
definePageMeta({ layout: 'panel', roles: ['doctor'] })
useSeoMeta({ title: 'Nowy artykuł', robots: 'noindex, nofollow' })

const toast = useToast()
const state = ref(emptyArticleForm())
const form = useTemplateRef('form')
const { snapshot, markSaved } = useUnsavedChanges(() => state.value)
const saving = ref(false)

async function saveArticle() {
  const input = await form.value?.validate()
  if (!input) return
  const sent = snapshot()
  saving.value = true
  try {
    const article = await $fetch('/api/panel/articles', { method: 'POST', body: input })
    markSaved(sent)
    toast.add({ title: 'Zapisano szkic', description: article.title, icon: 'i-lucide-check' })
    await navigateTo(`/panel/articles/${article.id}`, { replace: true })
  } catch {
    toast.add({
      title: 'Nie udało się zapisać szkicu',
      description: 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="article-new" :ui="{ body: 'gap-0 p-0 sm:p-0' }">
    <template #header>
      <UDashboardNavbar title="Nowy artykuł" :ui="{ title: 'font-serif text-xl' }">
        <template #leading>
          <UButton
            to="/panel/articles"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            aria-label="Wróć do listy artykułów"
          />
        </template>
        <template #right>
          <UButton
            label="Zapisz szkic"
            icon="i-lucide-save"
            :loading="saving"
            @click="saveArticle"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <ArticleForm ref="form" v-model="state" editable />
    </template>
  </UDashboardPanel>
</template>
