import type { StarterKitOptions } from '@tiptap/starter-kit'
import type { JSONContent } from '@tiptap/vue-3'

export const ARTICLE_HEADING_LEVELS = [2, 3, 4] as const

export const articleStarterKit = {
  heading: { levels: [...ARTICLE_HEADING_LEVELS] },
  code: false,
  codeBlock: false,
  link: { openOnClick: false, defaultProtocol: 'https' },
  dropcursor: { color: 'var(--ui-primary)', width: 2 },
} satisfies Partial<StarterKitOptions>

const NODES = new Set([
  'doc',
  'paragraph',
  'text',
  'hardBreak',
  'heading',
  'bulletList',
  'orderedList',
  'listItem',
  'blockquote',
  'horizontalRule',
])
const MARKS = new Set(['bold', 'italic', 'underline', 'strike', 'link'])
const SAFE_HREF = /^(https?:\/\/|mailto:|\/(?!\/))/i
const MAX_DEPTH = 32

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidMark(mark: unknown) {
  if (!isObject(mark) || typeof mark.type !== 'string' || !MARKS.has(mark.type)) return false
  if (mark.type !== 'link') return true
  const href = isObject(mark.attrs) ? mark.attrs.href : undefined
  return typeof href === 'string' && SAFE_HREF.test(href.trim())
}

function isValidNode(node: unknown, depth: number): boolean {
  if (!isObject(node) || depth > MAX_DEPTH) return false
  const { type, attrs, text, marks, content } = node
  if (typeof type !== 'string' || !NODES.has(type)) return false
  if (type === 'text' && typeof text !== 'string') return false
  if (
    type === 'heading' &&
    !ARTICLE_HEADING_LEVELS.some((level) => isObject(attrs) && attrs.level === level)
  ) {
    return false
  }
  if (marks !== undefined && !(Array.isArray(marks) && marks.every(isValidMark))) return false
  if (content === undefined) return true
  return Array.isArray(content) && content.every((child) => isValidNode(child, depth + 1))
}

export function isArticleContent(value: unknown): value is JSONContent {
  return isObject(value) && value.type === 'doc' && isValidNode(value, 0)
}
