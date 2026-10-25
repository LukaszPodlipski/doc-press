import { describe, expect, it } from 'vitest'
import { bindShortWords, bindTitle } from '../../shared/utils/typography'

const nbsp = '\u00A0'

describe('bindShortWords', () => {
  it('binds a single-letter word to the next word', () => {
    expect(bindShortWords('Artykuły o zdrowiu')).toBe(`Artykuły o${nbsp}zdrowiu`)
  })

  it('binds several single-letter words in a row', () => {
    expect(bindShortWords('ból i w nocy')).toBe(`ból i${nbsp}w${nbsp}nocy`)
  })

  it('handles an uppercase word at the start of the text', () => {
    expect(bindShortWords('W domu')).toBe(`W${nbsp}domu`)
  })

  it('leaves longer words unchanged', () => {
    expect(bindShortWords('Ból głowy: kiedy warto')).toBe('Ból głowy: kiedy warto')
  })
})

describe('bindTitle', () => {
  it('keeps the academic title together with the first name', () => {
    expect(bindTitle('dr n. med.', 'Anna Nowicka')).toBe(
      `dr${nbsp}n.${nbsp}med.${nbsp}Anna Nowicka`,
    )
  })
})
