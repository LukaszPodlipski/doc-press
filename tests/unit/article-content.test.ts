import { describe, expect, it } from 'vitest'
import { isArticleContent } from '../../shared/utils/article-content'

const text = (value: string, marks?: unknown[]) => ({ type: 'text', text: value, marks })
const doc = (...content: unknown[]) => ({ type: 'doc', content })
const link = (href: string) =>
  doc({ type: 'paragraph', content: [text('tu', [{ type: 'link', attrs: { href } }])] })

describe('isArticleContent', () => {
  it('FR1: accepts an empty document and every block the editor offers', () => {
    expect(isArticleContent(doc())).toBe(true)
    expect(
      isArticleContent(
        doc(
          { type: 'heading', attrs: { level: 2 }, content: [text('Objawy')] },
          { type: 'paragraph', content: [text('Ból ', [{ type: 'bold' }]), { type: 'hardBreak' }] },
          {
            type: 'bulletList',
            content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [text('a')] }] }],
          },
          { type: 'orderedList', attrs: { start: 1 }, content: [] },
          { type: 'blockquote', content: [{ type: 'paragraph' }] },
          { type: 'horizontalRule' },
        ),
      ),
    ).toBe(true)
  })

  it('FR1: refuses anything that is not a document', () => {
    expect(isArticleContent(null)).toBe(false)
    expect(isArticleContent('<p>tekst</p>')).toBe(false)
    expect(isArticleContent({ type: 'paragraph' })).toBe(false)
    expect(isArticleContent(doc('tekst'))).toBe(false)
  })

  it('FR1: refuses nodes and marks outside the editor set', () => {
    expect(isArticleContent(doc({ type: 'image', attrs: { src: '/a.png' } }))).toBe(false)
    expect(isArticleContent(doc({ type: 'codeBlock' }))).toBe(false)
    expect(
      isArticleContent(doc({ type: 'paragraph', content: [text('x', [{ type: 'code' }])] })),
    ).toBe(false)
  })

  it('FR1: allows heading levels 2 to 4 only, h1 is the title', () => {
    const heading = (level: unknown) => doc({ type: 'heading', attrs: { level }, content: [] })
    expect([2, 3, 4].every((level) => isArticleContent(heading(level)))).toBe(true)
    expect(isArticleContent(heading(1))).toBe(false)
    expect(isArticleContent(heading('2'))).toBe(false)
  })

  it('NFR2: allows web, mail and site links but no script urls', () => {
    expect(isArticleContent(link('https://pacjent.gov.pl'))).toBe(true)
    expect(isArticleContent(link('mailto:redakcja@docpress.pl'))).toBe(true)
    expect(isArticleContent(link('/articles/jak-mierzyc-cisnienie'))).toBe(true)
    expect(isArticleContent(link('javascript:alert(1)'))).toBe(false)
    expect(isArticleContent(link(' JavaScript:alert(1)'))).toBe(false)
    expect(isArticleContent(link('data:text/html,x'))).toBe(false)
    expect(isArticleContent(link('//evil.example'))).toBe(false)
  })

  it('NFR2: refuses a document nested deeper than the editor would ever go', () => {
    let node: unknown = { type: 'paragraph' }
    for (let i = 0; i < 40; i++) node = { type: 'blockquote', content: [node] }
    expect(isArticleContent(doc(node))).toBe(false)
  })
})
