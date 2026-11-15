<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { user, clear } = useUserSession()

const items = computed<NavigationMenuItem[]>(() =>
  user.value?.role === 'doctor'
    ? [{ label: 'Moje artykuły', icon: 'i-lucide-file-text', to: '/panel/articles' }]
    : [{ label: 'Start', icon: 'i-lucide-house', to: '/panel', exact: true }],
)

async function logout() {
  await clear()
  await navigateTo('/login')
}
</script>

<template>
  <UDashboardGroup>
    <UDashboardSidebar
      :ui="{
        root: 'border-default',
        header: 'h-(--ui-header-height)',
        footer: 'block border-t border-default py-4',
      }"
    >
      <template #header>
        <NuxtLink to="/" class="-ms-1 rounded-md p-1">
          <AppLogo />
        </NuxtLink>
      </template>

      <UNavigationMenu :items="items" orientation="vertical" :ui="{ link: 'text-base' }" />

      <template #footer>
        <div v-if="user" class="min-w-0">
          <p class="truncate font-medium text-highlighted">{{ user.email }}</p>
          <p class="text-sm text-muted">{{ ROLE_LABELS[user.role] }}</p>
        </div>
        <UButton
          label="Wyloguj się"
          icon="i-lucide-log-out"
          color="neutral"
          variant="ghost"
          class="mt-3 -ms-2.5"
          @click="logout"
        />
      </template>
    </UDashboardSidebar>

    <slot />
  </UDashboardGroup>
</template>
