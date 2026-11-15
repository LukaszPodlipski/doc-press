<script setup lang="ts">
import { articleSchema, type ArticleInput } from '#shared/schemas/article'
import type { ArticleFormState } from '~/utils/article-form'

const props = defineProps<{ editable: boolean }>()
const state = defineModel<ArticleFormState>({ required: true })

const { data: taxonomy } = useFetch('/api/panel/taxonomy', {
  key: 'taxonomy',
  default: () => ({ categories: [], tags: [] }),
})

const meta = computed(() => {
  if (props.editable) return ''
  const category = taxonomy.value.categories.find(({ id }) => id === state.value.categoryId)
  const tags = taxonomy.value.tags.filter(({ id }) => state.value.tagIds.includes(id))
  return [category?.name, ...tags.map(({ name }) => name)].filter(Boolean).join(' · ')
})

const form = useTemplateRef('form')
const editor = useTemplateRef('editor')

defineExpose({
  validate: () =>
    form.value!.validate({ silent: true, transform: true }) as Promise<ArticleInput | false>,
})
</script>

<template>
  <UForm ref="form" :schema="articleSchema" :state="state" class="flex flex-1 flex-col">
    <ArticleEditor ref="editor" v-model="state.content" :editable="editable">
      <slot />

      <template v-if="editable">
        <UFormField name="title">
          <UTextarea
            v-model="state.title"
            :rows="1"
            autoresize
            variant="none"
            placeholder="Tytuł artykułu"
            aria-label="Tytuł"
            class="w-full"
            :ui="{
              base: 'resize-none p-0 font-serif text-3xl/tight font-semibold text-balance text-highlighted md:text-4xl/tight',
            }"
            @keydown.enter.prevent="editor?.focus()"
          />
        </UFormField>

        <div class="mt-6 grid gap-4 border-b border-default pb-8 sm:grid-cols-2">
          <UFormField label="Kategoria" name="categoryId">
            <USelect
              v-model="state.categoryId"
              :items="taxonomy.categories"
              value-key="id"
              label-key="name"
              placeholder="Wybierz kategorię"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Tagi" name="tagIds">
            <USelectMenu
              v-model="state.tagIds"
              :items="taxonomy.tags"
              value-key="id"
              label-key="name"
              multiple
              placeholder="Dodaj tagi"
              class="w-full"
            />
          </UFormField>
        </div>
      </template>

      <div v-else class="border-b border-default pb-8">
        <h1
          class="font-serif text-3xl/tight font-semibold text-balance wrap-break-word text-highlighted md:text-4xl/tight"
        >
          {{ bindShortWords(state.title) }}
        </h1>
        <p class="mt-3 text-muted">{{ meta }}</p>
      </div>
    </ArticleEditor>
  </UForm>
</template>
