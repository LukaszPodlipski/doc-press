import type { DropdownMenuItem, EditorSuggestionMenuItem, EditorToolbarItem } from '@nuxt/ui'
import { mapEditorItems } from '@nuxt/ui/utils/editor'
import type { Editor, JSONContent } from '@tiptap/vue-3'

export function useArticleEditorItems() {
  const { t } = useI18n()

  const blocks = [
    { kind: 'paragraph', label: t('editor.paragraph'), icon: 'i-lucide-type' },
    { kind: 'heading', level: 2, label: t('editor.heading'), icon: 'i-lucide-heading-2' },
    { kind: 'heading', level: 3, label: t('editor.subheading'), icon: 'i-lucide-heading-3' },
    { kind: 'heading', level: 4, label: t('editor.smallSubheading'), icon: 'i-lucide-heading-4' },
    { kind: 'bulletList', label: t('editor.bulletList'), icon: 'i-lucide-list' },
    { kind: 'orderedList', label: t('editor.orderedList'), icon: 'i-lucide-list-ordered' },
    { kind: 'blockquote', label: t('editor.blockquote'), icon: 'i-lucide-text-quote' },
  ] as const

  const marks = [
    { kind: 'mark', mark: 'bold', icon: 'i-lucide-bold', tooltip: { text: t('editor.bold') } },
    {
      kind: 'mark',
      mark: 'italic',
      icon: 'i-lucide-italic',
      tooltip: { text: t('editor.italic') },
    },
    {
      kind: 'mark',
      mark: 'underline',
      icon: 'i-lucide-underline',
      tooltip: { text: t('editor.underline') },
    },
    {
      kind: 'mark',
      mark: 'strike',
      icon: 'i-lucide-strikethrough',
      tooltip: { text: t('editor.strike') },
    },
  ] as const

  const divider = {
    kind: 'horizontalRule',
    label: t('editor.horizontalRule'),
    icon: 'i-lucide-separator-horizontal',
  } as const

  const nodeLabels: Record<string, string> = {
    paragraph: t('editor.paragraph'),
    heading: t('editor.heading'),
    bulletList: t('editor.bulletList'),
    orderedList: t('editor.orderedList'),
    blockquote: t('editor.blockquote'),
    horizontalRule: t('editor.horizontalRule'),
  }

  const toolbar: EditorToolbarItem[][] = [
    [
      { kind: 'undo', icon: 'i-lucide-undo-2', tooltip: { text: t('editor.undo') } },
      { kind: 'redo', icon: 'i-lucide-redo-2', tooltip: { text: t('editor.redo') } },
    ],
    [
      {
        icon: 'i-lucide-heading',
        tooltip: { text: t('editor.headings') },
        content: { align: 'start' },
        items: blocks.filter((block) => block.kind === 'heading'),
      },
      {
        icon: 'i-lucide-list',
        tooltip: { text: t('editor.lists') },
        content: { align: 'start' },
        items: blocks.filter((block) => block.kind.endsWith('List')),
      },
      {
        kind: 'blockquote',
        icon: 'i-lucide-text-quote',
        tooltip: { text: t('editor.blockquote') },
      },
      { ...divider, label: undefined, tooltip: { text: divider.label } },
    ],
    [...marks],
    [{ slot: 'link', icon: 'i-lucide-link' }],
  ]

  const bubble: EditorToolbarItem[][] = [
    [
      {
        label: t('editor.turnInto'),
        trailingIcon: 'i-lucide-chevron-down',
        activeColor: 'neutral',
        activeVariant: 'ghost',
        content: { align: 'start' },
        items: [{ type: 'label', label: t('editor.turnInto') }, ...blocks],
      },
    ],
    [...marks],
    [{ slot: 'link', icon: 'i-lucide-link' }],
  ]

  const suggestions: EditorSuggestionMenuItem[][] = [
    [{ type: 'label', label: t('editor.style') }, ...blocks],
    [{ type: 'label', label: t('editor.insert') }, divider],
  ]

  const selected = ref<{ node: JSONContent; pos: number }>()

  function dragHandle(editor: Editor): DropdownMenuItem[][] {
    const type = selected.value?.node.type
    if (!type) return []
    const pos = selected.value!.pos

    return mapEditorItems(editor, [
      [
        { type: 'label', label: nodeLabels[type] ?? type },
        { label: t('editor.turnInto'), icon: 'i-lucide-repeat-2', children: [...blocks] },
        {
          kind: 'clearFormatting',
          pos,
          label: t('editor.clearFormatting'),
          icon: 'i-lucide-remove-formatting',
        },
      ],
      [
        { kind: 'duplicate', pos, label: t('editor.duplicate'), icon: 'i-lucide-copy' },
        { kind: 'moveUp', pos, label: t('editor.moveUp'), icon: 'i-lucide-arrow-up' },
        { kind: 'moveDown', pos, label: t('editor.moveDown'), icon: 'i-lucide-arrow-down' },
      ],
      [{ kind: 'delete', pos, label: t('editor.delete'), icon: 'i-lucide-trash-2' }],
    ]) as DropdownMenuItem[][]
  }

  return { toolbar, bubble, suggestions, selected, dragHandle }
}
