<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { user, clear } = useUserSession()
const { t } = useI18n()
const reviewer = computed(() => user.value?.role === 'reviewer')
const avatar = computed(() => {
  const { firstName, lastName, avatarUrl } = user.value!
  return {
    name: `${firstName} ${lastName}`,
    initials: doctorInitials(firstName, lastName),
    photoUrl: avatarUrl ?? undefined,
  }
})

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
        { label: t('panelNav.articles'), icon: 'i-lucide-files', to: '/panel/admin/articles' },
        { label: t('panelNav.accounts'), icon: 'i-lucide-users', to: '/panel/admin/users' },
        { label: t('panelNav.landing'), icon: 'i-lucide-house', to: '/panel/admin/landing' },
      ]
    case 'reviewer':
      return [
        {
          label: t('panelNav.reviewQueue'),
          icon: 'i-lucide-inbox',
          to: '/panel/reviews',
          badge: queue.value.length || undefined,
        },
      ]
    default:
      return [
        { label: t('panelNav.myArticles'), icon: 'i-lucide-file-text', to: '/panel/articles' },
      ]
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
        <NuxtLink
          v-if="user"
          to="/panel/profile"
          :aria-label="$t('panelNav.myProfile', { name: avatar.name })"
          :title="user.email"
          class="-mx-2 flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-elevated"
          active-class="bg-elevated"
        >
          <DoctorAvatar :doctor="avatar" size="lg" />
          <span class="min-w-0">
            <span class="block truncate font-medium text-highlighted">{{ avatar.name }}</span>
            <span class="block text-sm text-muted">{{ $t(`role.${user.role}`) }}</span>
          </span>
        </NuxtLink>
        <UButton
          :label="$t('panelNav.logout')"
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
