<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { ownProfileSchema, type OwnProfileInput } from '#shared/schemas/user'

definePageMeta({ layout: 'panel' })
const { t } = useI18n()
useSeoMeta({ title: () => t('profile.title'), robots: 'noindex, nofollow' })

const toast = useToast()
const form = useTemplateRef('form')
const { fetch: refreshSession } = useUserSession()

const {
  data: profile,
  error,
  refresh,
} = await useFetch('/api/panel/profile', {
  key: 'own-profile',
})

const state = reactive({
  firstName: profile.value?.firstName ?? '',
  lastName: profile.value?.lastName ?? '',
  bio: profile.value?.doctor?.bio ?? '',
})
const { dirty, snapshot, markSaved } = useUnsavedChanges(() => state)

const avatar = computed(() => {
  const { firstName, lastName, avatarUrl } = profile.value!
  return {
    name: `${firstName} ${lastName}`,
    initials: doctorInitials(firstName, lastName),
    photoUrl: avatarUrl ?? undefined,
  }
})

const stamp = computed(() => {
  const doctor = profile.value?.doctor
  if (!doctor) return null
  return {
    ...avatar.value,
    title: doctor.title,
    pwz: doctor.pwzNumber,
    specializations: doctor.specializations.map(({ name }) => name),
  }
})

async function changePhoto(photoUrl: string | undefined) {
  profile.value = { ...profile.value!, avatarUrl: photoUrl ?? null }
  await refreshSession()
}

const saving = ref(false)

async function saveProfile(event: FormSubmitEvent<OwnProfileInput>) {
  const sent = snapshot()
  saving.value = true
  try {
    await $fetch('/api/panel/profile', { method: 'PUT', body: event.data })
    await Promise.all([refresh(), refreshSession()])
    markSaved(sent)
    toast.add({ title: t('profile.saved'), icon: 'i-lucide-check' })
  } catch {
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
</script>

<template>
  <UDashboardPanel id="own-profile">
    <template #header>
      <UDashboardNavbar :title="$t('profile.title')" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton
            v-if="profile?.doctor"
            :to="`/doctors/${profile.doctor.id}`"
            target="_blank"
            :label="$t('common.publicProfile')"
            icon="i-lucide-external-link"
            color="neutral"
            variant="ghost"
            class="hidden sm:inline-flex"
          />
          <UButton
            :label="$t('common.save')"
            icon="i-lucide-check"
            :loading="saving"
            :disabled="!profile || !dirty"
            @click="form?.submit()"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error" class="flex flex-wrap items-center gap-4">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{ $t('profile.loadFailed') }}
        </p>
        <UButton :label="$t('common.retry')" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <div v-else-if="profile" class="mx-auto w-full max-w-2xl space-y-10 pb-12">
        <section aria-labelledby="photo-heading" class="space-y-4">
          <h2 id="photo-heading" class="font-serif text-xl font-semibold text-highlighted">
            {{ $t('common.photo') }}
          </h2>
          <AvatarUpload
            :doctor="avatar"
            endpoint="/api/panel/profile/avatar"
            @change="changePhoto"
          />
        </section>

        <UForm
          ref="form"
          :schema="ownProfileSchema"
          :state="state"
          class="space-y-5"
          @submit="saveProfile"
        >
          <div>
            <h2 class="font-serif text-xl font-semibold text-highlighted">
              {{ $t('profile.accountData') }}
            </h2>
            <p class="mt-1 text-sm text-muted">
              <span class="break-all">{{ profile.email }}</span> · {{ $t(`role.${profile.role}`) }}
            </p>
          </div>
          <div class="grid gap-5 sm:grid-cols-2">
            <UFormField :label="$t('account.firstName')" name="firstName" required>
              <UInput v-model="state.firstName" autocomplete="given-name" class="w-full" />
            </UFormField>
            <UFormField :label="$t('account.lastName')" name="lastName" required>
              <UInput v-model="state.lastName" autocomplete="family-name" class="w-full" />
            </UFormField>
          </div>
          <UFormField
            v-if="profile.doctor"
            :label="$t('account.bio')"
            name="bio"
            :description="$t('profile.bioDescription')"
          >
            <UTextarea v-model="state.bio" :rows="5" autoresize class="w-full" />
          </UFormField>
        </UForm>

        <section v-if="stamp" aria-labelledby="stamp-heading" class="space-y-4">
          <div>
            <h2 id="stamp-heading" class="font-serif text-xl font-semibold text-highlighted">
              {{ $t('profile.stamp') }}
            </h2>
            <p class="mt-1 text-sm text-muted">
              {{ $t('profile.stampDescription') }}
            </p>
          </div>
          <DoctorStamp :doctor="stamp" size="md" />
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>
