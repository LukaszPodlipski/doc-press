<script setup lang="ts">
import { articleSchema, type ArticleInput } from '#shared/schemas/article'
import type { ArticleFormState } from '~/utils/article-form'

const state = defineModel<ArticleFormState>({ required: true })

const { data: taxonomy } = useFetch('/api/panel/taxonomy', {
  key: 'taxonomy',
  default: () => ({ categories: [], tags: [] }),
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
    <ArticleEditor ref="editor" v-model="state.content" editable>
      <slot />

      <UFormField name="title">
        <UTextarea
          v-model="state.title"
          :rows="1"
          autoresize
          variant="none"
          :placeholder="$t('articleForm.titlePlaceholder')"
          :aria-label="$t('articleForm.title')"
          class="w-full"
          :ui="{
            base: 'resize-none p-0 font-serif text-3xl/tight font-semibold text-balance text-highlighted md:text-4xl/tight',
          }"
          @keydown.enter.prevent="editor?.focus()"
        />
      </UFormField>

      <div class="mt-6 grid gap-4 border-b border-default pb-8 sm:grid-cols-2">
        <UFormField :label="$t('articleForm.category')" name="categoryId">
          <USelect
            v-model="state.categoryId"
            :items="taxonomy.categories"
            value-key="id"
            label-key="name"
            :placeholder="$t('articleForm.categoryPlaceholder')"
            class="w-full"
          />
        </UFormField>
        <UFormField :label="$t('articleForm.tags')" name="tagIds">
          <USelectMenu
            v-model="state.tagIds"
            :items="taxonomy.tags"
            value-key="id"
            label-key="name"
            multiple
            :placeholder="$t('articleForm.tagsPlaceholder')"
            class="w-full"
          />
        </UFormField>
      </div>
    </ArticleEditor>
  </UForm>
</template>
