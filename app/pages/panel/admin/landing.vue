<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import {
  LANDING_DESCRIPTION_MAX,
  LANDING_TITLE_MAX,
  landingPageSchema,
  type LandingPageInput,
} from '#shared/schemas/landing'

definePageMeta({ layout: 'panel', roles: ['admin'] })
useSeoMeta({ title: 'Strona główna', robots: 'noindex, nofollow' })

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

const dateFormat = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'long', timeStyle: 'short' })
const saving = ref(false)

async function saveLanding(event: FormSubmitEvent<LandingPageInput>) {
  const sent = snapshot()
  saving.value = true
  try {
    await $fetch('/api/panel/admin/landing', { method: 'PUT', body: event.data })
    await refresh()
    markSaved(sent)
    toast.add({ title: 'Zapisano stronę główną', icon: 'i-lucide-check' })
  } catch {
    toast.add({
      title: 'Nie udało się zapisać strony głównej',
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
  <UDashboardPanel id="admin-landing">
    <template #header>
      <UDashboardNavbar title="Strona główna" :ui="{ title: 'font-serif text-xl' }">
        <template #right>
          <UButton
            to="/"
            target="_blank"
            label="Otwórz stronę"
            icon="i-lucide-external-link"
            color="neutral"
            variant="ghost"
            class="hidden sm:inline-flex"
          />
          <UButton
            label="Zapisz"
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
          Nie udało się wczytać strony głównej.
        </p>
        <UButton label="Spróbuj ponownie" color="neutral" variant="outline" @click="refresh()" />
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
            Tytuł i opis widać na górze strony głównej, w wynikach wyszukiwania Google i przy
            udostępnianiu linku.
            <template v-if="landing?.updatedAt">
              Ostatnia zmiana:
              <time :datetime="landing.updatedAt">
                {{ dateFormat.format(new Date(landing.updatedAt)) }}</time
              >.
            </template>
          </p>
          <UFormField
            label="Tytuł"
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
            label="Opis"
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
            Podgląd
          </h2>
          <div class="mt-3 rounded-lg border border-default bg-default p-6 sm:p-8">
            <p
              class="font-serif leading-[1.04] font-semibold tracking-[-0.02em] text-balance wrap-break-word text-highlighted"
              :class="landingTitleSize(state.title)"
            >
              {{ bindShortWords(state.title.trim() || 'Tytuł strony głównej') }}
            </p>
            <p class="mt-5 max-w-2xl text-lg text-pretty wrap-break-word text-toned sm:text-xl">
              {{ state.description.trim() || 'Opis strony głównej' }}
            </p>
          </div>
        </section>
      </div>
    </template>
  </UDashboardPanel>
</template>
