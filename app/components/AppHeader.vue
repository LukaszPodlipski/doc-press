<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const route = useRoute()

const items = computed<NavigationMenuItem[]>(() => [
  { label: 'Artykuły', to: '/articles', active: route.path.startsWith('/articles') },
  { label: 'Lekarze', to: '/doctors', active: route.path.startsWith('/doctors') },
  { label: 'Kategorie', to: '/categories', active: route.path.startsWith('/categories') },
])
</script>

<template>
  <UHeader :ui="{ root: 'border-b-3 border-double border-default' }">
    <template #left>
      <NuxtLink to="/" class="-ms-1 rounded-md p-1">
        <AppLogo />
      </NuxtLink>
    </template>

    <UNavigationMenu :items="items" variant="link" :ui="{ link: 'text-base' }" />

    <template #right>
      <UColorModeButton size="lg" />
      <UButton
        label="Zaloguj"
        icon="i-lucide-log-in"
        color="neutral"
        variant="ghost"
        to="/panel"
        class="hidden sm:inline-flex"
      />
    </template>

    <template #body>
      <UNavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
      <USeparator class="my-4" />
      <UButton
        label="Zaloguj"
        icon="i-lucide-log-in"
        color="neutral"
        variant="subtle"
        to="/panel"
        block
      />
    </template>
  </UHeader>
</template>
