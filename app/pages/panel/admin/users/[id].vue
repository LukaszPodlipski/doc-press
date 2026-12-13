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
const { t } = useI18n()
const { accountDeleteWarning } = useDeleteWarnings()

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
    toast.add({ title: t('profile.saved'), description: fullName.value, icon: 'i-lucide-check' })
  } catch (failure) {
    if ((failure as { data?: { data?: { field?: string } } }).data?.data?.field === 'pwzNumber') {
      form.value?.setErrors([{ name: 'pwzNumber', message: t('account.pwzTaken') }], 'pwzNumber')
      return
    }
    toast.add({
      title: t('profile.saveFailed'),
      description: t('common.tryAgainLater'),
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
      title: isActive ? t('account.activated') : t('account.deactivated'),
      description: fullName.value,
      icon: 'i-lucide-check',
    })
    deactivateOpen.value = false
  } catch {
    toast.add({
      title: t('account.statusChangeFailed'),
      description: t('common.tryAgainLater'),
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
    toast.add({ title: t('account.deleted'), description: fullName.value, icon: 'i-lucide-check' })
    deleteOpen.value = false
    await navigateTo('/panel/admin/users')
  } catch {
    toast.add({
      title: t('account.deleteFailed'),
      description: t('common.tryAgainLater'),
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
            :aria-label="$t('account.backToList')"
          />
        </template>
        <template #right>
          <UButton
            v-if="doctor"
            :to="`/doctors/${doctor.id}`"
            target="_blank"
            :label="$t('common.publicProfile')"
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
              :aria-label="$t('account.deactivate')"
              @click="deactivateOpen = true"
            >
              <span class="max-sm:sr-only">{{ $t('account.deactivate') }}</span>
            </UButton>
            <UButton
              v-else
              icon="i-lucide-user-check"
              color="neutral"
              variant="outline"
              :aria-label="$t('account.activate')"
              :loading="changingStatus"
              @click="setActive(true)"
            >
              <span class="max-sm:sr-only">{{ $t('account.activate') }}</span>
            </UButton>
            <UButton
              icon="i-lucide-trash-2"
              color="error"
              variant="outline"
              :aria-label="$t('common.delete')"
              @click="deleteOpen = true"
            >
              <span class="max-sm:sr-only">{{ $t('common.delete') }}</span>
            </UButton>
          </template>
          <UButton
            :label="$t('common.save')"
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
            {{ $t('common.photo') }}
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
              {{ doctor ? $t('account.doctorProfile') : $t('profile.accountData') }}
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
            <UFormField :label="$t('account.firstName')" name="firstName" required>
              <UInput v-model="state.firstName" autocomplete="off" class="w-full" />
            </UFormField>
            <UFormField :label="$t('account.lastName')" name="lastName" required>
              <UInput v-model="state.lastName" autocomplete="off" class="w-full" />
            </UFormField>
            <template v-if="doctor">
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
            </template>
          </div>
          <template v-if="doctor">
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
          </template>
        </UForm>
      </div>

      <UModal
        v-model:open="deactivateOpen"
        :title="$t('account.deactivateTitle')"
        :description="$t('account.deactivateDescription', { name: fullName })"
        :dismissible="!changingStatus"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              :label="$t('common.cancel')"
              color="neutral"
              variant="ghost"
              :disabled="changingStatus"
              @click="close"
            />
            <UButton
              :label="$t('account.deactivateButton')"
              color="error"
              :loading="changingStatus"
              @click="setActive(false)"
            />
          </div>
        </template>
      </UModal>

      <UModal
        v-model:open="deleteOpen"
        :title="$t('account.deleteTitle')"
        :description="accountDeleteWarning(fullName, profile!.role)"
        :dismissible="!changingStatus"
      >
        <template #footer="{ close }">
          <div class="flex w-full flex-wrap justify-end gap-2">
            <UButton
              :label="$t('common.cancel')"
              color="neutral"
              variant="ghost"
              :disabled="changingStatus"
              @click="close"
            />
            <UButton
              :label="$t('account.deleteButton')"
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
