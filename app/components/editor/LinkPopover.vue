<script setup lang="ts">
import type { Editor } from '@tiptap/vue-3'

const props = defineProps<{
  editor: Editor
  autoOpen?: boolean
}>()

const open = ref(false)
const url = ref('')

const active = computed(() => props.editor.isActive('link'))
const disabled = computed(() => {
  if (!props.editor.isEditable) return true
  return props.editor.state.selection.empty && !active.value
})

watch(
  () => props.editor,
  (editor, _, onCleanup) => {
    const updateUrl = () => {
      url.value = editor.getAttributes('link').href ?? ''
    }
    updateUrl()
    editor.on('selectionUpdate', updateUrl)
    onCleanup(() => editor.off('selectionUpdate', updateUrl))
  },
  { immediate: true },
)

watch(active, (isActive) => {
  if (isActive && props.autoOpen) open.value = true
})

function setLink() {
  const href = url.value.trim()
  if (!href) return

  props.editor.chain().focus().extendMarkRange('link').setLink({ href }).run()
  open.value = false
}

function removeLink() {
  props.editor
    .chain()
    .focus()
    .extendMarkRange('link')
    .unsetLink()
    .setMeta('preventAutolink', true)
    .run()
  url.value = ''
  open.value = false
}

function openLink() {
  if (url.value) window.open(url.value, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <UPopover v-model:open="open" :ui="{ content: 'p-0.5' }">
    <UTooltip :text="$t('editor.link')">
      <UButton
        icon="i-lucide-link"
        color="neutral"
        active-color="primary"
        variant="ghost"
        active-variant="soft"
        size="sm"
        :aria-label="$t('editor.link')"
        :active="active"
        :disabled="disabled"
      />
    </UTooltip>

    <template #content>
      <UInput
        v-model="url"
        autofocus
        name="url"
        type="url"
        variant="none"
        :placeholder="$t('editor.linkPlaceholder')"
        :aria-label="$t('editor.linkUrl')"
        class="w-72"
        @keydown.enter.prevent="setLink"
      >
        <div class="me-0.5 flex items-center">
          <UButton
            icon="i-lucide-corner-down-left"
            variant="ghost"
            size="sm"
            :aria-label="$t('editor.applyLink')"
            :disabled="!url"
            @click="setLink"
          />
          <USeparator orientation="vertical" class="mx-1 h-6" />
          <UButton
            icon="i-lucide-external-link"
            color="neutral"
            variant="ghost"
            size="sm"
            :aria-label="$t('editor.openInNewTab')"
            :disabled="!url"
            @click="openLink"
          />
          <UButton
            icon="i-lucide-trash-2"
            color="neutral"
            variant="ghost"
            size="sm"
            :aria-label="$t('editor.removeLink')"
            :disabled="!active"
            @click="removeLink"
          />
        </div>
      </UInput>
    </template>
  </UPopover>
</template>
