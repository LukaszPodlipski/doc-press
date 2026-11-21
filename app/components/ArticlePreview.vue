<script setup lang="ts">
import type { JSONContent } from '@tiptap/vue-3'

const props = defineProps<{
  article: {
    title: string
    category: { name: string }
    tags: { name: string }[]
    content: JSONContent
  }
}>()

const meta = computed(() =>
  [props.article.category.name, ...props.article.tags.map(({ name }) => name)].join(' · '),
)
</script>

<template>
  <ArticleEditor :model-value="article.content" :editable="false">
    <slot />

    <div class="border-b border-default pb-8">
      <h1
        class="font-serif text-3xl/tight font-semibold text-balance wrap-break-word text-highlighted md:text-4xl/tight"
      >
        {{ bindShortWords(article.title) }}
      </h1>
      <p class="mt-3 text-muted">{{ meta }}</p>
    </div>
  </ArticleEditor>
</template>
