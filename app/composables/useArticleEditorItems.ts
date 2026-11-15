import type { DropdownMenuItem, EditorSuggestionMenuItem, EditorToolbarItem } from '@nuxt/ui'
import { mapEditorItems } from '@nuxt/ui/utils/editor'
import type { Editor, JSONContent } from '@tiptap/vue-3'

const blocks = [
  { kind: 'paragraph', label: 'Akapit', icon: 'i-lucide-type' },
  { kind: 'heading', level: 2, label: 'Nagłówek', icon: 'i-lucide-heading-2' },
  { kind: 'heading', level: 3, label: 'Podtytuł', icon: 'i-lucide-heading-3' },
  { kind: 'heading', level: 4, label: 'Mały podtytuł', icon: 'i-lucide-heading-4' },
  { kind: 'bulletList', label: 'Lista punktowana', icon: 'i-lucide-list' },
  { kind: 'orderedList', label: 'Lista numerowana', icon: 'i-lucide-list-ordered' },
  { kind: 'blockquote', label: 'Cytat', icon: 'i-lucide-text-quote' },
] as const

const marks = [
  { kind: 'mark', mark: 'bold', icon: 'i-lucide-bold', tooltip: { text: 'Pogrubienie' } },
  { kind: 'mark', mark: 'italic', icon: 'i-lucide-italic', tooltip: { text: 'Kursywa' } },
  {
    kind: 'mark',
    mark: 'underline',
    icon: 'i-lucide-underline',
    tooltip: { text: 'Podkreślenie' },
  },
  {
    kind: 'mark',
    mark: 'strike',
    icon: 'i-lucide-strikethrough',
    tooltip: { text: 'Przekreślenie' },
  },
] as const

const divider = {
  kind: 'horizontalRule',
  label: 'Linia oddzielająca',
  icon: 'i-lucide-separator-horizontal',
} as const

const nodeLabels: Record<string, string> = {
  paragraph: 'Akapit',
  heading: 'Nagłówek',
  bulletList: 'Lista punktowana',
  orderedList: 'Lista numerowana',
  blockquote: 'Cytat',
  horizontalRule: 'Linia oddzielająca',
}

export function useArticleEditorItems() {
  const toolbar: EditorToolbarItem[][] = [
    [
      { kind: 'undo', icon: 'i-lucide-undo-2', tooltip: { text: 'Cofnij' } },
      { kind: 'redo', icon: 'i-lucide-redo-2', tooltip: { text: 'Ponów' } },
    ],
    [
      {
        icon: 'i-lucide-heading',
        tooltip: { text: 'Nagłówki' },
        content: { align: 'start' },
        items: blocks.filter((block) => block.kind === 'heading'),
      },
      {
        icon: 'i-lucide-list',
        tooltip: { text: 'Listy' },
        content: { align: 'start' },
        items: blocks.filter((block) => block.kind.endsWith('List')),
      },
      { kind: 'blockquote', icon: 'i-lucide-text-quote', tooltip: { text: 'Cytat' } },
      { ...divider, label: undefined, tooltip: { text: divider.label } },
    ],
    [...marks],
    [{ slot: 'link', icon: 'i-lucide-link' }],
  ]

  const bubble: EditorToolbarItem[][] = [
    [
      {
        label: 'Zamień na',
        trailingIcon: 'i-lucide-chevron-down',
        activeColor: 'neutral',
        activeVariant: 'ghost',
        content: { align: 'start' },
        items: [{ type: 'label', label: 'Zamień na' }, ...blocks],
      },
    ],
    [...marks],
    [{ slot: 'link', icon: 'i-lucide-link' }],
  ]

  const suggestions: EditorSuggestionMenuItem[][] = [
    [{ type: 'label', label: 'Styl' }, ...blocks],
    [{ type: 'label', label: 'Wstaw' }, divider],
  ]

  const selected = ref<{ node: JSONContent; pos: number }>()

  function dragHandle(editor: Editor): DropdownMenuItem[][] {
    const type = selected.value?.node.type
    if (!type) return []
    const pos = selected.value!.pos

    return mapEditorItems(editor, [
      [
        { type: 'label', label: nodeLabels[type] ?? type },
        { label: 'Zamień na', icon: 'i-lucide-repeat-2', children: [...blocks] },
        {
          kind: 'clearFormatting',
          pos,
          label: 'Usuń formatowanie',
          icon: 'i-lucide-remove-formatting',
        },
      ],
      [
        { kind: 'duplicate', pos, label: 'Duplikuj', icon: 'i-lucide-copy' },
        { kind: 'moveUp', pos, label: 'Przenieś wyżej', icon: 'i-lucide-arrow-up' },
        { kind: 'moveDown', pos, label: 'Przenieś niżej', icon: 'i-lucide-arrow-down' },
      ],
      [{ kind: 'delete', pos, label: 'Usuń', icon: 'i-lucide-trash-2' }],
    ]) as DropdownMenuItem[][]
  }

  return { toolbar, bubble, suggestions, selected, dragHandle }
}
