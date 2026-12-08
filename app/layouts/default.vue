<script setup lang="ts">
const route = useRoute()
const origin = useRuntimeConfig().public.siteUrl.replace(/\/+$/, '') || useRequestURL().origin

// a category filter is a section of its own, other query parameters are views of the same page
const canonical = computed(() => {
  const category = route.path === '/articles' ? route.query.category : undefined
  const query = typeof category === 'string' ? `?category=${encodeURIComponent(category)}` : ''
  return `${origin}${route.path}${query}`
})

useHead({ link: [{ rel: 'canonical', href: canonical }] })
useSeoMeta({ ogUrl: canonical })
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <AppHeader />
    <UMain class="min-h-0 flex-1">
      <slot />
    </UMain>
    <AppFooter />
  </div>
</template>
