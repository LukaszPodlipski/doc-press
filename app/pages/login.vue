<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { loginSchema, type LoginInput } from '#shared/schemas/auth'

const { t } = useI18n()

useSeoMeta({
  title: () => t('login.title'),
  description: () => t('login.description'),
  robots: 'noindex, nofollow',
})

const route = useRoute()
const { user, fetch: refreshSession } = useUserSession()

const state = reactive({ email: '', password: '' })
const showPassword = ref(false)
const error = ref('')

function redirectTo(role: Role) {
  const target = route.query.redirect
  return typeof target === 'string' && target.startsWith('/panel/') ? target : PANEL_HOME[role]
}

function errorMessage(cause: unknown) {
  const status = (cause as { statusCode?: number }).statusCode
  if (status === 401) return t('login.invalidCredentials')
  if (status === 403) return t('login.inactive')
  return t('login.failed')
}

async function onSubmit(event: FormSubmitEvent<LoginInput>) {
  error.value = ''
  try {
    await $fetch('/api/auth/login', { method: 'POST', body: event.data })
    await refreshSession()
    await navigateTo(redirectTo(user.value!.role))
  } catch (cause) {
    error.value = errorMessage(cause)
  }
}
</script>

<template>
  <UContainer class="max-w-md py-16 sm:py-24">
    <h1
      class="text-center font-serif text-3xl leading-[1.1] font-semibold tracking-[-0.015em] text-balance text-highlighted sm:text-4xl"
    >
      {{ $t('login.heading') }}
    </h1>

    <UForm :schema="loginSchema" :state="state" class="mt-8 space-y-6" @submit="onSubmit">
      <UFormField
        :label="$t('login.email')"
        name="email"
        size="xl"
        :ui="{ label: 'text-base font-medium text-highlighted' }"
      >
        <UInput
          v-model="state.email"
          type="email"
          autocomplete="username"
          :placeholder="$t('login.emailPlaceholder')"
          class="w-full"
          :ui="{ base: 'h-14 text-base' }"
        />
      </UFormField>

      <UFormField
        :label="$t('login.password')"
        name="password"
        size="xl"
        :ui="{ label: 'text-base font-medium text-highlighted' }"
      >
        <UInput
          id="password"
          v-model="state.password"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="current-password"
          :placeholder="$t('login.passwordPlaceholder')"
          class="w-full"
          :ui="{ base: 'h-14 text-base', trailing: 'pe-2' }"
        >
          <template #trailing>
            <UButton
              color="neutral"
              variant="link"
              size="lg"
              :icon="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
              :aria-label="showPassword ? $t('common.hidePassword') : $t('common.showPassword')"
              :aria-pressed="showPassword"
              aria-controls="password"
              @click="showPassword = !showPassword"
            />
          </template>
        </UInput>
      </UFormField>

      <p v-if="error" role="alert" class="flex gap-2 text-base text-error">
        <UIcon name="i-lucide-circle-alert" class="mt-1 size-4 shrink-0" />
        {{ error }}
      </p>

      <UButton
        type="submit"
        :label="$t('login.submit')"
        size="xl"
        block
        loading-auto
        class="h-14 text-base"
      />
    </UForm>
  </UContainer>
</template>
