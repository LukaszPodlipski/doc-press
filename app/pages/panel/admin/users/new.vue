<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { createUserSchema, type CreateUserInput } from '#shared/schemas/user'

definePageMeta({ layout: 'panel', roles: ['admin'] })
const { t } = useI18n()
useSeoMeta({ title: () => t('adminUsers.new'), robots: 'noindex, nofollow' })

const toast = useToast()
const form = useTemplateRef('form')

const state = reactive({
  role: 'doctor' as CreateUserInput['role'],
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  title: '',
  pwzNumber: '',
  specializationIds: [] as string[],
  bio: '',
})
const { snapshot, markSaved } = useUnsavedChanges(() => state)

const { data: specializations } = await useFetch('/api/panel/admin/specializations', {
  key: 'specializations',
  default: () => [],
})

const roles = computed(() => [
  { label: t('role.doctor'), value: 'doctor', description: t('adminUsers.doctorRoleDescription') },
  {
    label: t('role.reviewer'),
    value: 'reviewer',
    description: t('adminUsers.reviewerRoleDescription'),
  },
])

const showPassword = ref(false)
const saving = ref(false)

const PASSWORD_ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function generatePassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(14))
  state.password = Array.from(
    bytes,
    (byte) => PASSWORD_ALPHABET[byte % PASSWORD_ALPHABET.length],
  ).join('')
  showPassword.value = true
  form.value?.clear('password')
}

const TAKEN = {
  email: 'account.emailTaken',
  pwzNumber: 'account.pwzTaken',
}

async function createAccount(event: FormSubmitEvent<CreateUserInput>) {
  const sent = snapshot()
  saving.value = true
  try {
    const account = await $fetch('/api/panel/admin/users', { method: 'POST', body: event.data })
    markSaved(sent)
    toast.add({
      title: t('adminUsers.created'),
      description: `${account.firstName} ${account.lastName}, ${account.email}`,
      icon: 'i-lucide-check',
    })
    await navigateTo('/panel/admin/users')
  } catch (failure) {
    const field = (failure as { data?: { data?: { field?: keyof typeof TAKEN } } }).data?.data
      ?.field
    if (field && field in TAKEN) {
      form.value?.setErrors([{ name: field, message: t(TAKEN[field]) }], field)
      return
    }
    toast.add({
      title: t('adminUsers.createFailed'),
      description: t('common.tryAgainLater'),
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="admin-user-new">
    <template #header>
      <UDashboardNavbar :title="$t('adminUsers.new')" :ui="{ title: 'font-serif text-xl' }">
        <template #leading>
          <UButton
            to="/panel/admin/users"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            :aria-label="$t('account.backToList')"
          />
        </template>
        <template #right>
          <UButton
            :label="$t('adminUsers.create')"
            icon="i-lucide-user-plus"
            :loading="saving"
            @click="form?.submit()"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <UForm
        ref="form"
        :schema="createUserSchema"
        :state="state"
        class="mx-auto w-full max-w-2xl space-y-10 pb-12"
        @submit="createAccount"
      >
        <UFormField name="role">
          <URadioGroup
            v-model="state.role"
            :items="roles"
            :legend="$t('account.role')"
            variant="card"
            orientation="horizontal"
            :ui="{
              legend: 'mb-3 text-base font-medium text-highlighted',
              fieldset: 'grid gap-3 sm:grid-cols-2',
            }"
          />
        </UFormField>

        <section aria-labelledby="account-heading" class="space-y-5">
          <h2 id="account-heading" class="font-serif text-xl font-semibold text-highlighted">
            {{ $t('adminUsers.loginData') }}
          </h2>
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField :label="$t('account.firstName')" name="firstName" required>
              <UInput v-model="state.firstName" autocomplete="off" class="w-full" />
            </UFormField>
            <UFormField :label="$t('account.lastName')" name="lastName" required>
              <UInput v-model="state.lastName" autocomplete="off" class="w-full" />
            </UFormField>
          </div>
          <UFormField :label="$t('account.email')" name="email" required>
            <UInput v-model="state.email" type="email" autocomplete="off" class="w-full" />
          </UFormField>
          <UFormField
            :label="$t('account.password')"
            name="password"
            :description="$t('adminUsers.passwordDescription')"
            required
          >
            <div class="flex flex-wrap gap-2">
              <UInput
                id="new-password"
                v-model="state.password"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="new-password"
                class="min-w-0 flex-1 font-mono"
                :ui="{ trailing: 'pe-1' }"
              >
                <template #trailing>
                  <UButton
                    color="neutral"
                    variant="link"
                    :icon="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                    :aria-label="
                      showPassword ? $t('common.hidePassword') : $t('common.showPassword')
                    "
                    :aria-pressed="showPassword"
                    aria-controls="new-password"
                    @click="showPassword = !showPassword"
                  />
                </template>
              </UInput>
              <UButton
                :label="$t('adminUsers.generatePassword')"
                icon="i-lucide-dices"
                color="neutral"
                variant="outline"
                @click="generatePassword"
              />
            </div>
          </UFormField>
        </section>

        <section v-if="state.role === 'doctor'" aria-labelledby="profile-heading" class="space-y-5">
          <div>
            <h2 id="profile-heading" class="font-serif text-xl font-semibold text-highlighted">
              {{ $t('account.doctorProfile') }}
            </h2>
            <p class="mt-1 text-sm text-muted">
              {{ $t('adminUsers.doctorProfileDescription') }}
            </p>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField :label="$t('account.title')" name="title">
              <UInput
                v-model="state.title"
                :placeholder="$t('account.titlePlaceholder')"
                class="w-full"
              />
            </UFormField>
            <UFormField :label="$t('account.pwz')" name="pwzNumber" required>
              <UInput
                v-model="state.pwzNumber"
                inputmode="numeric"
                maxlength="7"
                autocomplete="off"
                class="w-full tabular-nums"
              />
            </UFormField>
          </div>
          <UFormField :label="$t('account.specializations')" name="specializationIds" required>
            <USelectMenu
              v-model="state.specializationIds"
              :items="specializations"
              value-key="id"
              label-key="name"
              multiple
              :placeholder="$t('account.specializationsPlaceholder')"
              class="w-full"
            />
          </UFormField>
          <UFormField :label="$t('account.bio')" name="bio">
            <UTextarea v-model="state.bio" :rows="4" autoresize class="w-full" />
          </UFormField>
        </section>
      </UForm>
    </template>
  </UDashboardPanel>
</template>
