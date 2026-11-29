<script setup lang="ts">
import type { JSONContent } from '@tiptap/vue-3'
import { articleStarterKit } from '#shared/utils/article-content'

defineProps<{ editable: boolean }>()
const content = defineModel<JSONContent>({ required: true })

const { toolbar, bubble, suggestions, selected, dragHandle } = useArticleEditorItems()

const editorRef = useTemplateRef('editorRef')
defineExpose({ focus: () => editorRef.value?.editor?.commands.focus('start') })

const column = 'mx-auto w-full max-w-3xl'
const gutter = 'px-4 sm:px-20'
// an invisible copy reserves room for a wrapped placeholder, so it doesn't overlap the next block
const placeholderSpace = [
  '[&_:is(p,h1,h2,h3,h4,h5,h6).is-empty]:after:content-[attr(data-placeholder)]',
  '[&_:is(p,h1,h2,h3,h4,h5,h6).is-empty]:after:block',
  '[&_:is(p,h1,h2,h3,h4,h5,h6).is-empty]:after:invisible',
  '[&_:is(p,h1,h2,h3,h4,h5,h6).is-empty]:after:-mt-[1lh]',
]
</script>

<template>
  <UEditor
    ref="editorRef"
    v-slot="{ editor, handlers }"
    v-model="content"
    content-type="json"
    :starter-kit="articleStarterKit"
    :image="false"
    :mention="false"
    :editable="editable"
    :editor-props="{ attributes: { 'aria-label': $t('editor.content') } }"
    :placeholder="$t('editor.placeholder')"
    :ui="{
      root: 'flex flex-1 flex-col',
      content: column,
      base: [
        gutter,
        'pt-8 pb-24 text-base/7',
        '[&_:is(h1,h2,h3,h4,h5,h6)]:font-serif [&_:is(h1,h2,h3,h4,h5,h6)]:font-semibold [&_:is(h1,h2,h3,h4,h5,h6)]:text-balance',
        '[&_h2]:text-3xl/tight [&_h3]:text-2xl/tight [&_h4]:text-xl/snug',
        placeholderSpace,
      ],
    }"
  >
    <div
      v-if="editable"
      class="sticky top-0 z-10 overflow-x-auto border-b border-default bg-default px-4 py-2"
    >
      <UEditorToolbar
        :editor="editor"
        :items="toolbar"
        :aria-label="$t('editor.formatting')"
        class="mx-auto max-w-3xl sm:px-16"
      >
        <template #link>
          <EditorLinkPopover :editor="editor" auto-open />
        </template>
      </UEditorToolbar>
    </div>

    <div :class="[column, gutter, 'pt-8 sm:pt-12']">
      <slot />
    </div>

    <template v-if="editable">
      <UEditorToolbar
        :editor="editor"
        :items="bubble"
        layout="bubble"
        :should-show="({ view, state }) => view.hasFocus() && !state.selection.empty"
      >
        <template #link>
          <EditorLinkPopover :editor="editor" />
        </template>
      </UEditorToolbar>

      <UEditorSuggestionMenu :editor="editor" :items="suggestions" />

      <UEditorDragHandle v-slot="{ ui, onClick }" :editor="editor" @node-change="selected = $event">
        <UButton
          icon="i-lucide-plus"
          color="neutral"
          variant="ghost"
          size="sm"
          :aria-label="$t('editor.insertBlock')"
          :class="ui.handle()"
          @click="
            (event: MouseEvent) => {
              event.stopPropagation()
              const node = onClick()
              handlers.suggestion?.execute(editor, { pos: node?.pos }).run()
            }
          "
        />
        <UDropdownMenu
          v-slot="{ open }"
          :modal="false"
          :items="dragHandle(editor)"
          :content="{ side: 'left' }"
          :ui="{ content: 'w-52', label: 'text-xs' }"
          @update:open="editor.chain().setMeta('lockDragHandle', $event).run()"
        >
          <UButton
            icon="i-lucide-grip-vertical"
            color="neutral"
            variant="ghost"
            active-variant="soft"
            size="sm"
            :aria-label="$t('editor.blockMenu')"
            :active="open"
            :class="ui.handle()"
          />
        </UDropdownMenu>
      </UEditorDragHandle>
    </template>
  </UEditor>
</template>
