<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import {
  accountNameSchema,
  doctorProfileUpdateSchema,
  type AccountNameInput,
  type DoctorProfileUpdateInput,
} from '#shared/schemas/user'

definePageMeta({ layout: 'panel', roles: ['admin'] })

const id = useRoute().params.id as string
const toast = useToast()
const form = useTemplateRef('form')
const { user: me } = useUserSession()

const [{ data: profile, error }, { data: specializations }] = await Promise.all([
  useFetch(`/api/panel/admin/users/${id}/profile`, { key: `admin-doctor-profile-${id}` }),
  useFetch('/api/panel/admin/specializations', { key: 'specializations', default: () => [] }),
])

if (error.value || !profile.value) {
  throw createError({
    statusCode: error.value?.statusCode ?? 404,
    statusMessage: 'User not found',
    fatal: true,
  })
}

const doctor = computed(() => profile.value!.doctor)
const fullName = computed(() => {
  const { firstName, lastName } = profile.value!
  return doctor.value
    ? doctorName({ ...doctor.value, firstName, lastName })
    : `${firstName} ${lastName}`
})
useSeoMeta({ title: () => fullName.value, robots: 'noindex, nofollow' })

const schema = computed(() => (doctor.value ? doctorProfileUpdateSchema : accountNameSchema))
const state = reactive({
  firstName: profile.value.firstName,
  lastName: profile.value.lastName,
  title: profile.value.doctor?.title ?? '',
  pwzNumber: profile.value.doctor?.pwzNumber ?? '',
  specializationIds: profile.value.doctor?.specializations.map(({ id }) => id) ?? [],
  bio: profile.value.doctor?.bio ?? '',
})
const { dirty, snapshot, markSaved } = useUnsavedChanges(() => state)

const avatar = computed(() => ({
  name: `${profile.value!.firstName} ${profile.value!.lastName}`,
  initials: doctorInitials(profile.value!.firstName, profile.value!.lastName),
  photoUrl: profile.value!.avatarUrl ?? undefined,
}))

function changePhoto(photoUrl: string | undefined) {
  profile.value = { ...profile.value!, avatarUrl: photoUrl ?? null }
}

const saving = ref(false)

async function saveProfile(event: FormSubmitEvent<AccountNameInput | DoctorProfileUpdateInput>) {
  const sent = snapshot()
  saving.value = true
  try {
    profile.value = await $fetch<NonNullable<typeof profile.value>>(
      `/api/panel/admin/users/${id}/profile`,
      { method: 'PUT', body: event.data },
    )
    markSaved(sent)
    toast.add({ title: 'Zapisano profil', description: fullName.value, icon: 'i-lucide-check' })
  } catch (failure) {
    if ((failure as { data?: { data?: { field?: string } } }).data?.data?.field === 'pwzNumber') {
      form.value?.setErrors(
        [{ name: 'pwzNumber', message: 'Ten numer PWZ ma już inny lekarz.' }],
        'pwzNumber',
      )
      return
    }
    toast.add({
      title: 'Nie udało się zapisać profilu',
      description: 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    saving.value = false
  }
}

const isOwn = computed(() => me.value?.id === id)
const deactivateOpen = ref(false)
const deleteOpen = ref(false)
const changingStatus = ref(false)

async function setActive(isActive: boolean) {
  changingStatus.value = true
  try {
    const updated = await $fetch(`/api/panel/admin/users/${id}`, {
      method: 'PATCH',
      body: { isActive },
    })
    profile.value = { ...profile.value!, isActive: updated.isActive }
    toast.add({
      title: isActive ? 'Aktywowano konto' : 'Dezaktywowano konto',
      description: fullName.value,
      icon: 'i-lucide-check',
    })
    deactivateOpen.value = false
  } catch {
    toast.add({
      title: 'Nie udało się zmienić statusu konta',
      description: 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    changingStatus.value = false
  }
}

async function deleteAccount() {
  changingStatus.value = true
  try {
    await $fetch(`/api/panel/admin/users/${id}`, { method: 'DELETE' })
    markSaved()
    toast.add({ title: 'Usunięto konto', description: fullName.value, icon: 'i-lucide-check' })
    deleteOpen.value = false
    await navigateTo('/panel/admin/users')
  } catch {
    toast.add({
      title: 'Nie udało się usunąć konta',
      description: 'Spróbuj ponownie za chwilę.',
      color: 'error',
      icon: 'i-lucide-circle-alert',
    })
  } finally {
    changingStatus.value = false
  }
}
</script>

<template>
  <UDashboardPanel id="admin-doctor-profile">
    <template #header>
      <UDashboardNavbar :title="fullName" :ui="{ title: 'font-serif text-xl' }">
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
            v-if="doctor"
            :to="`/doctors/${doctor.id}`"
            target="_blank"
            label="Profil publiczny"
            icon="i-lucide-external-link"
            color="neutral"
            variant="ghost"
            class="hidden sm:inline-flex"
          />
          <template v-if="!isOwn">
            <UButton
              v-if="profile?.isActive"
              icon="i-lucide-user-x"
              color="neutral"
              variant="outline"
              aria-label="Dezaktywuj"
              @click="deactivateOpen = true"
            >
              <span class="max-sm:sr-only">Dezaktywuj</span>
            </UButton>
            <UButton
              v-else
              icon="i-lucide-user-check"
              color="neutral"
              variant="outline"
              aria-label="Aktywuj"
              :loading="changingStatus"
              @click="setActive(true)"
            >
              <span class="max-sm:sr-only">Aktywuj</span>
            </UButton>
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="outline"
              aria-label="Usuń"
              @click="deleteOpen = true"
            >
              <span class="max-sm:sr-only">Usuń</span>
            </UButton>
          </template>
          <UButton
            label="Zapisz"
            icon="i-lucide-check"
            :loading="saving"
            :disabled="!dirty"
            @click="form?.submit()"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="profile" class="mx-auto w-full max-w-2xl space-y-10 pb-12">
        <section aria-labelledby="photo-heading" class="space-y-4">
          <h2 id="photo-heading" class="font-serif text-xl font-semibold text-highlighted">
            Zdjęcie
          </h2>
          <AvatarUpload
            :doctor="avatar"
            :endpoint="`/api/panel/admin/users/${id}/avatar`"
            @change="changePhoto"
          />
        </section>

        <UForm ref="form" :schema="schema" :state="state" class="space-y-5" @submit="saveProfile">
          <div>
            <h2 class="font-serif text-xl font-semibold text-highlighted">
              {{ doctor ? 'Profil lekarza' : 'Dane konta' }}
            </h2>
            <p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <span class="break-all">{{ profile.email }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ $t(`role.${profile.role}`) }}</span>
              <span aria-hidden="true">·</span>
              <AccountStatusBadge :active="profile.isActive" />
            </p>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField label="Imię" name="firstName" required>
              <UInput v-model="state.firstName" autocomplete="off" class="w-full" />
            </UFormField>
            <UFormField label="Nazwisko" name="lastName" required>
              <UInput v-model="state.lastName" autocomplete="off" class="w-full" />
            </UFormField>
            <template v-if="doctor">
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
            </template>
          </div>
          <template v-if="doctor">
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
          </template>
        </UForm>
      </div>

      <UModal
        v-model:open="deactivateOpen"
        title="Dezaktywować konto?"
        :description="`${fullName} utraci dostęp do panelu.`"
        :dismissible="!changingStatus"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              label="Anuluj"
              color="neutral"
              variant="ghost"
              :disabled="changingStatus"
              @click="close"
            />
            <UButton
              label="Dezaktywuj konto"
              color="error"
              :loading="changingStatus"
              @click="setActive(false)"
            />
          </div>
        </template>
      </UModal>

      <UModal
        v-model:open="deleteOpen"
        title="Usunąć konto na stałe?"
        :description="accountDeleteWarning(fullName, profile!.role)"
        :dismissible="!changingStatus"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              label="Anuluj"
              color="neutral"
              variant="ghost"
              :disabled="changingStatus"
              @click="close"
            />
            <UButton
              label="Usuń konto"
              icon="i-lucide-trash-2"
              color="error"
              :loading="changingStatus"
              @click="deleteAccount"
            />
          </div>
        </template>
      </UModal>
    </template>
  </UDashboardPanel>
</template>
