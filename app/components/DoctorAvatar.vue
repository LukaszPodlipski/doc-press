<script setup lang="ts">
import type { AvatarProps } from '@nuxt/ui'
import type { DemoDoctor } from '~/data/landing-demo'

defineProps<{
  doctor: Pick<DemoDoctor, 'name' | 'initials' | 'photoUrl'>
  size?: AvatarProps['size']
}>()
</script>

<template>
  <UAvatar
    :src="doctor.photoUrl"
    :text="doctor.initials"
    :alt="doctor.name"
    :size="size"
    :ui="{
      root: 'shrink-0 bg-primary/10 ring-1 ring-primary/20',
      fallback: 'font-serif font-semibold text-(--ui-color-primary-800)',
    }"
  />
</template>
