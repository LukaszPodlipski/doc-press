<script setup lang="ts">
definePageMeta({
  layout: 'panel',
  middleware: () => {
    const { user } = useUserSession()
    if (user.value?.role === 'doctor') {
      return navigateTo('/panel/articles', { replace: true })
    }
  },
})

useSeoMeta({ title: 'Panel', robots: 'noindex, nofollow' })

const { user } = useUserSession()
</script>

<template>
  <UDashboardPanel id="panel-home">
    <template #header>
      <UDashboardNavbar title="Panel" :ui="{ title: 'font-serif text-xl' }" />
    </template>

    <template #body>
      <p v-if="user" class="text-lg text-toned">
        Zalogowano jako <span class="font-medium text-highlighted">{{ user.email }}</span> ·
        {{ ROLE_LABELS[user.role] }}
      </p>
    </template>
  </UDashboardPanel>
</template>
