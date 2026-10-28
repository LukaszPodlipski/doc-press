<script setup lang="ts">
useSeoMeta({ title: 'Panel', robots: 'noindex, nofollow' })

const { user, clear } = useUserSession()

async function logout() {
  await clear()
  await navigateTo('/login')
}
</script>

<template>
  <UContainer class="py-12 sm:py-16">
    <div class="flex flex-wrap items-baseline justify-between gap-4 border-b border-default pb-4">
      <h1 class="font-serif text-3xl font-semibold text-highlighted sm:text-4xl">Panel</h1>
      <UButton
        label="Wyloguj się"
        icon="i-lucide-log-out"
        color="neutral"
        variant="ghost"
        size="lg"
        @click="logout"
      />
    </div>
    <p v-if="user" class="mt-6 text-lg text-toned">
      Zalogowano jako <span class="font-medium text-highlighted">{{ user.email }}</span> ·
      {{ ROLE_LABELS[user.role] }}
    </p>
  </UContainer>
</template>
