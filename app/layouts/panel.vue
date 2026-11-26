<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { user, clear } = useUserSession()
const reviewer = computed(() => user.value?.role === 'reviewer')
const fullName = computed(() =>
  user.value?.firstName ? `${user.value.firstName} ${user.value.lastName}` : user.value?.email,
)

const { data: queue } = useFetch('/api/panel/reviews', {
  key: 'review-queue',
  default: () => [],
  immediate: reviewer.value,
})

const route = useRoute()

function roleLinks() {
  switch (user.value?.role) {
    case 'admin':
      return [
        { label: 'Artykuły', icon: 'i-lucide-files', to: '/panel/admin/articles' },
        { label: 'Konta', icon: 'i-lucide-users', to: '/panel/admin/users' },
        { label: 'Strona główna', icon: 'i-lucide-house', to: '/panel/admin/landing' },
      ]
    case 'reviewer':
      return [
        {
          label: 'Do recenzji',
          icon: 'i-lucide-inbox',
          to: '/panel/reviews',
          badge: queue.value.length || undefined,
        },
      ]
    default:
      return [{ label: 'Moje artykuły', icon: 'i-lucide-file-text', to: '/panel/articles' }]
  }
}

const items = computed<NavigationMenuItem[]>(() =>
  roleLinks().map((link) => ({ ...link, active: route.path.startsWith(link.to) })),
)

async function logout() {
  await clear()
  await navigateTo('/login')
}
</script>

<template>
  <UDashboardGroup unit="rem">
    <UDashboardSidebar
      :default-size="16"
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
          <p class="truncate font-medium text-highlighted" :title="user.email">{{ fullName }}</p>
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
