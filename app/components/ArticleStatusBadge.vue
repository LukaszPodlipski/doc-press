<script setup lang="ts">
import type { BadgeProps } from '@nuxt/ui'
import type { ArticleStatus } from '#shared/utils/article-workflow'

defineProps<{ status: ArticleStatus }>()

const colors: Record<ArticleStatus, BadgeProps['color']> = {
  draft: 'neutral',
  in_review: 'warning',
  rejected: 'error',
  published: 'success',
}
</script>

<template>
  <UBadge
    :label="$t(`articleStatus.${status}`)"
    :color="colors[status]"
    variant="subtle"
    size="lg"
  />
</template>
