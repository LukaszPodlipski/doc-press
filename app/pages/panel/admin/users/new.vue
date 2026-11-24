<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { createUserSchema, type CreateUserInput } from '#shared/schemas/user'

definePageMeta({ layout: 'panel', roles: ['admin'] })
useSeoMeta({ title: 'Nowe konto', robots: 'noindex, nofollow' })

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

const roles = [
  { label: 'Lekarz', value: 'doctor', description: 'Pisze artykuły i wysyła je do recenzji.' },
  { label: 'Recenzent', value: 'reviewer', description: 'Zatwierdza albo odrzuca artykuły.' },
]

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
  email: 'To konto już istnieje. Podaj inny adres e-mail.',
  pwzNumber: 'Ten numer PWZ ma już inny lekarz.',
}

async function createAccount(event: FormSubmitEvent<CreateUserInput>) {
  const sent = snapshot()
  saving.value = true
  try {
    const account = await $fetch('/api/panel/admin/users', { method: 'POST', body: event.data })
    markSaved(sent)
    toast.add({
      title: 'Utworzono konto',
      description: `${account.firstName} ${account.lastName}, ${account.email}`,
      icon: 'i-lucide-check',
    })
    await navigateTo('/panel/admin/users')
  } catch (failure) {
    const field = (failure as { data?: { data?: { field?: keyof typeof TAKEN } } }).data?.data
      ?.field
    if (field && field in TAKEN) {
      form.value?.setErrors([{ name: field, message: TAKEN[field] }], field)
      return
    }
    toast.add({
      title: 'Nie udało się utworzyć konta',
      description: 'Spróbuj ponownie za chwilę.',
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
      <UDashboardNavbar title="Nowe konto" :ui="{ title: 'font-serif text-xl' }">
        <template #leading>
          <UButton
            to="/panel/admin/users"
            icon="i-lucide-arrow-left"
            color="neutral"
            variant="ghost"
            aria-label="Wróć do listy kont"
          />
        </template>
        <template #right>
          <UButton
            label="Utwórz konto"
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
            legend="Rola"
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
            Dane logowania
          </h2>
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField label="Imię" name="firstName" required>
              <UInput v-model="state.firstName" autocomplete="off" class="w-full" />
            </UFormField>
            <UFormField label="Nazwisko" name="lastName" required>
              <UInput v-model="state.lastName" autocomplete="off" class="w-full" />
            </UFormField>
          </div>
          <UFormField label="E-mail" name="email" required>
            <UInput v-model="state.email" type="email" autocomplete="off" class="w-full" />
          </UFormField>
          <UFormField
            label="Hasło"
            name="password"
            description="Co najmniej 8 znaków. Przekaż je osobie, dla której zakładasz konto."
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
                    :aria-label="showPassword ? 'Ukryj hasło' : 'Pokaż hasło'"
                    :aria-pressed="showPassword"
                    aria-controls="new-password"
                    @click="showPassword = !showPassword"
                  />
                </template>
              </UInput>
              <UButton
                label="Wygeneruj"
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
              Profil lekarza
            </h2>
            <p class="mt-1 text-sm text-muted">
              Czytelnicy zobaczą te dane przy artykułach i na profilu lekarza.
            </p>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField label="Tytuł" name="title">
              <UInput v-model="state.title" placeholder="np. dr n. med." class="w-full" />
            </UFormField>
            <UFormField label="Numer PWZ" name="pwzNumber" required>
              <UInput
                v-model="state.pwzNumber"
                inputmode="numeric"
                maxlength="7"
                autocomplete="off"
                class="w-full tabular-nums"
              />
            </UFormField>
          </div>
          <UFormField label="Specjalizacje" name="specializationIds" required>
            <USelectMenu
              v-model="state.specializationIds"
              :items="specializations"
              value-key="id"
              label-key="name"
              multiple
              placeholder="Wybierz specjalizacje"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Bio" name="bio">
            <UTextarea v-model="state.bio" :rows="4" autoresize class="w-full" />
          </UFormField>
        </section>
      </UForm>
    </template>
  </UDashboardPanel>
</template>
