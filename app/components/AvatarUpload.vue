<script setup lang="ts">
import { AVATAR_MAX_BYTES, AVATAR_TYPES } from '#shared/schemas/media'

const props = defineProps<{
  doctor: { name: string; initials: string; photoUrl?: string }
  endpoint: string
}>()
const emit = defineEmits<{ change: [photoUrl: string | undefined] }>()

const toast = useToast()
const { t } = useI18n()
const busy = ref<'upload' | 'remove'>()

function showError(title: string, description = t('common.tryAgainLater')) {
  toast.add({ title, description, color: 'error', icon: 'i-lucide-circle-alert' })
}

async function uploadPhoto(file: unknown) {
  if (!(file instanceof File)) return
  if (!AVATAR_TYPES.includes(file.type))
    return showError(t('avatar.unsupportedFormat'), t('avatar.wrongType'))
  if (file.size > AVATAR_MAX_BYTES)
    return showError(t('avatar.tooLargeTitle'), t('avatar.tooLarge'))

  const body = new FormData()
  body.append('file', file)
  busy.value = 'upload'
  try {
    const { avatarUrl } = await $fetch<{ avatarUrl: string | null }>(props.endpoint, {
      method: 'PUT',
      body,
    })
    emit('change', avatarUrl ?? undefined)
    toast.add({ title: t('avatar.saved'), icon: 'i-lucide-check' })
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode
    if (status === 413) showError(t('avatar.tooLargeTitle'), t('avatar.tooLarge'))
    else if (status === 422) showError(t('avatar.unreadable'), t('avatar.wrongType'))
    else showError(t('avatar.saveFailed'))
  } finally {
    busy.value = undefined
  }
}

async function removePhoto() {
  busy.value = 'remove'
  try {
    await $fetch(props.endpoint, { method: 'DELETE' })
    emit('change', undefined)
    toast.add({ title: t('avatar.removed'), icon: 'i-lucide-check' })
  } catch {
    showError(t('avatar.removeFailed'))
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
    @reject="showError(t('avatar.unsupportedFormat'), t('avatar.wrongType'))"
  >
    <div class="flex flex-wrap items-center gap-5">
      <DoctorAvatar :doctor="doctor" size="3xl" />
      <div class="space-y-2">
        <div class="flex flex-wrap gap-2">
          <UButton
            :label="doctor.photoUrl ? t('avatar.change') : t('avatar.add')"
            icon="i-lucide-camera"
            color="neutral"
            variant="outline"
            :loading="busy === 'upload'"
            :disabled="!!busy"
            @click="open()"
          />
          <UButton
            v-if="doctor.photoUrl"
            :label="t('avatar.remove')"
            color="error"
            variant="ghost"
            :loading="busy === 'remove'"
            :disabled="!!busy"
            @click="removePhoto"
          />
        </div>
        <p class="text-sm text-muted">{{ t('avatar.hint') }}</p>
      </div>
    </div>
  </UFileUpload>
</template>
