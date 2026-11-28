<script setup lang="ts">
import type { AvatarProps } from '@nuxt/ui'

defineProps<{
  doctor: { name: string; initials: string; photoUrl?: string }
  size?: AvatarProps['size']
}>()
</script>

<template>
  <!-- IPX cannot read /media files from S3; avatars are resized on upload instead -->
  <UAvatar
    :src="doctor.photoUrl"
    :text="doctor.initials"
    :alt="doctor.name"
    :size="size"
    :as="{ img: 'img' }"
    :ui="{
      root: 'shrink-0 bg-primary/10 ring-1 ring-primary/20',
      fallback: 'font-serif font-semibold text-(--ui-color-primary-800)',
    }"
  />
</template>
