<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    article: {
      slug: string
      title: string
      excerpt: string
      publishedAt: string
      category: { name: string; slug: string }
      doctor: { id: string; title: string | null; name: string; specializations: string[] }
    }
    level?: 2 | 3
    showCategory?: boolean
    showAuthor?: boolean
  }>(),
  { level: 3, showCategory: false, showAuthor: true },
)

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long' })
const author = computed(() => {
  const { title, name } = props.article.doctor
  return title ? bindTitle(title, name) : name
})
</script>

<template>
  <article>
    <NuxtLink
      v-if="showCategory"
      :to="{ path: '/articles', query: { category: article.category.slug } }"
      class="mb-1.5 inline-block text-sm font-medium text-primary hover:underline"
    >
      {{ article.category.name }}
    </NuxtLink>
    <component
      :is="`h${level}`"
      class="font-serif text-xl leading-snug font-semibold text-balance text-highlighted"
    >
      <NuxtLink :to="`/articles/${article.slug}`" class="decoration-primary/40 hover:underline">
        {{ bindShortWords(article.title) }}
      </NuxtLink>
    </component>
    <p class="mt-1.5 line-clamp-2 text-base text-muted">{{ article.excerpt }}</p>
    <p class="mt-2 text-sm text-muted">
      <template v-if="showAuthor">
        <NuxtLink
          :to="`/doctors/${article.doctor.id}`"
          class="font-medium text-default hover:text-primary"
        >
          {{ author }}</NuxtLink
        >, {{ article.doctor.specializations.join(', ') }} ·
      </template>
      <time :datetime="article.publishedAt" class="whitespace-nowrap">
        {{ dateFormat.format(new Date(article.publishedAt)) }}
      </time>
    </p>
  </article>
</template>
