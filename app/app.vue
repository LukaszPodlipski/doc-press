<script setup lang="ts">
import { pl } from '@nuxt/ui/locale'

useHead({
  htmlAttrs: { lang: 'pl' },
  link: [
    { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
    { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
  ],
  meta: [{ name: 'theme-color', content: '#00bba7' }],
})

useSeoMeta({
  titleTemplate: (title) => (title && title !== 'DocPress' ? `${title} · DocPress` : 'DocPress'),
  ogSiteName: 'DocPress',
})
</script>

<template>
  <UApp :locale="pl">
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
