<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import {
  LANDING_DESCRIPTION_MAX,
  LANDING_TITLE_MAX,
  landingPageSchema,
  type LandingPageInput,
} from '#shared/schemas/landing'

definePageMeta({ layout: 'panel', roles: ['admin'] })
const { d, t } = useI18n()
useSeoMeta({ title: () => t('adminLanding.title'), robots: 'noindex, nofollow' })

const toast = useToast()
const form = useTemplateRef('form')

const {
  data: landing,
  error,
  refresh,
} = await useFetch('/api/panel/admin/landing', {
  key: 'admin-landing',
})

const state = reactive({
  title: landing.value?.title ?? '',
  description: landing.value?.description ?? '',
})
const { dirty, snapshot, markSaved } = useUnsavedChanges(() => state)

const saving = ref(false)

async function saveLanding(event: FormSubmitEvent<LandingPageInput>) {
  const sent = snapshot()
  saving.value = true
  try {
    await $fetch('/api/panel/admin/landing', { method: 'PUT', body: event.data })
    await refresh()
    markSaved(sent)
    toast.add({ title: t('adminLanding.saved'), icon: 'i-lucide-check' })
  } catch {
    toast.add({
      title: t('adminLanding.saveFailed'),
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
  <UDashboardPanel id="admin-landing">
    <template #header>
      <UDashboardNavbar :title="$t('adminLanding.title')" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton
            to="/"
            target="_blank"
            :label="$t('adminLanding.openPage')"
            icon="i-lucide-external-link"
            color="neutral"
            variant="ghost"
            class="hidden sm:inline-flex"
          />
          <UButton
            :label="$t('common.save')"
            icon="i-lucide-check"
            :loading="saving"
            :disabled="!landing || !dirty"
            @click="form?.submit()"
          />
        </template>
      </UDashboardNavbar>
    </template>

    <template #body>
      <div v-if="error" class="flex flex-wrap items-center gap-4">
        <p class="flex items-center gap-2 text-error">
          <UIcon name="i-lucide-circle-alert" class="size-5 shrink-0" />
          {{ $t('adminLanding.loadFailed') }}
        </p>
        <UButton :label="$t('common.retry')" color="neutral" variant="outline" @click="refresh()" />
      </div>

      <div v-else class="mx-auto w-full max-w-3xl space-y-10 pb-12">
        <UForm
          ref="form"
          :schema="landingPageSchema"
          :state="state"
          class="space-y-5"
          @submit="saveLanding"
        >
          <p class="text-sm text-muted">
            <i18n-t v-if="landing?.updatedAt" keypath="adminLanding.lastChange" scope="global">
              <template #date>
                <time :datetime="landing.updatedAt">{{
                  d(new Date(landing.updatedAt), 'dateTime')
                }}</time>
              </template>
            </i18n-t>
          </p>
          <UFormField
            :label="$t('adminLanding.titleField')"
            name="title"
            :hint="`${state.title.length}/${LANDING_TITLE_MAX}`"
            required
          >
            <UTextarea
              v-model="state.title"
              :rows="1"
              :maxlength="LANDING_TITLE_MAX"
              autoresize
              class="w-full"
            />
          </UFormField>
          <UFormField
            :label="$t('adminLanding.descriptionField')"
            name="description"
            :hint="`${state.description.length}/${LANDING_DESCRIPTION_MAX}`"
            required
          >
            <UTextarea
              v-model="state.description"
              :rows="3"
              :maxlength="LANDING_DESCRIPTION_MAX"
              autoresize
              class="w-full"
            />
          </UFormField>
        </UForm>

        <section aria-labelledby="landing-preview-heading">
          <h2
            id="landing-preview-heading"
            class="text-sm font-medium tracking-wide text-muted uppercase"
          >
            {{ $t('adminLanding.preview') }}
          </h2>
          <div class="mt-3 rounded-lg border border-default bg-default p-6 sm:p-8">
            <p
              class="font-serif leading-[1.04] font-semibold tracking-[-0.02em] text-balance wrap-break-word text-highlighted"
              :class="landingTitleSize(state.title)"
            >
              {{ bindShortWords(state.title.trim() || $t('adminLanding.titlePlaceholder')) }}
            </p>
            <p class="mt-5 max-w-2xl text-lg text-pretty wrap-break-word text-toned sm:text-xl">
              {{ state.description.trim() || $t('adminLanding.descriptionPlaceholder') }}
            </p>
          </div>
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>
