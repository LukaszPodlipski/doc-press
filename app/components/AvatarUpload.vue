<script setup lang="ts">
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from '#shared/schemas/media'

const props = defineProps<{
  doctor: { name: string; initials: string; photoUrl?: string }
  endpoint: string
}>()
const emit = defineEmits<{ change: [photoUrl: string | undefined] }>()

const toast = useToast()
const busy = ref<'upload' | 'remove'>()

const WRONG_TYPE = 'Wybierz plik JPEG, PNG albo WebP.'
const TOO_LARGE = 'Wybierz plik do 5 MB.'

function showError(title: string, description = 'Spróbuj ponownie za chwilę.') {
  toast.add({ title, description, color: 'error', icon: 'i-lucide-circle-alert' })
}

async function uploadPhoto(file: unknown) {
  if (!(file instanceof File)) return
  if (!AVATAR_TYPES.includes(file.type)) return showError('Nieobsługiwany format', WRONG_TYPE)
  if (file.size > AVATAR_MAX_BYTES) return showError('Zdjęcie jest za duże', TOO_LARGE)

  const body = new FormData()
  body.append('file', file)
  busy.value = 'upload'
  try {
    const { avatarUrl } = await $fetch<{ avatarUrl: string | null }>(props.endpoint, {
      method: 'PUT',
      body,
    })
    emit('change', avatarUrl ?? undefined)
    toast.add({ title: 'Zapisano zdjęcie', icon: 'i-lucide-check' })
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    if (status === 413) showError('Zdjęcie jest za duże', TOO_LARGE)
    else if (status === 422) showError('Nie udało się odczytać zdjęcia', WRONG_TYPE)
    else showError('Nie udało się zapisać zdjęcia')
  } finally {
    busy.value = undefined
  }
}

async function removePhoto() {
  busy.value = 'remove'
  try {
    await $fetch(props.endpoint, { method: 'DELETE' })
    emit('change', undefined)
    toast.add({ title: 'Usunięto zdjęcie', icon: 'i-lucide-check' })
  } catch {
    showError('Nie udało się usunąć zdjęcia')
  } finally {
    busy.value = undefined
  }
}
</script>

<template>
  <UFileUpload
    v-slot="{ open }"
    :model-value="null"
    :accept="AVATAR_TYPES.join(',')"
    :preview="false"
    :interactive="false"
    reset
    @update:model-value="uploadPhoto"
    @reject="showError('Nieobsługiwany format', WRONG_TYPE)"
  >
    <div class="flex flex-wrap items-center gap-5">
      <DoctorAvatar :doctor="doctor" size="3xl" />
      <div class="space-y-2">
        <div class="flex flex-wrap gap-2">
          <UButton
            :label="doctor.photoUrl ? 'Zmień zdjęcie' : 'Dodaj zdjęcie'"
            icon="i-lucide-camera"
            color="neutral"
            variant="outline"
            :loading="busy === 'upload'"
            :disabled="!!busy"
            @click="open()"
          />
          <UButton
            v-if="doctor.photoUrl"
            label="Usuń zdjęcie"
            color="error"
            variant="ghost"
            :loading="busy === 'remove'"
            :disabled="!!busy"
            @click="removePhoto"
          />
        </div>
        <p class="text-sm text-muted">
          JPEG, PNG albo WebP do 5 MB. Zdjęcie zostanie przycięte do kwadratu.
        </p>
      </div>
    </div>
  </UFileUpload>
</template>
