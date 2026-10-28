<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const route = useRoute()
const { loggedIn } = useUserSession()

const account = computed(() =>
  loggedIn.value
    ? { label: 'Panel', icon: 'i-lucide-layout-dashboard', to: '/panel' }
    : { label: 'Zaloguj', icon: 'i-lucide-log-in', to: '/login' },
)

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
      <UButton v-bind="account" color="neutral" variant="ghost" class="hidden sm:inline-flex" />
    </template>

    <template #body>
      <UNavigationMenu :items="items" orientation="vertical" class="-mx-2.5" />
      <USeparator class="my-4" />
      <UButton v-bind="account" color="neutral" variant="subtle" block />
    </template>
  </UHeader>
</template>
