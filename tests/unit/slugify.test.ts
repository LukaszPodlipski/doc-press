import { describe, expect, it } from 'vitest'
import { slugify } from '../../shared/utils/slugify'

describe('slugify', () => {
  it('removes Polish diacritics', () => {
    expect(slugify('Zdrowie dziecka i żółć')).toBe('zdrowie-dziecka-i-zolc')
  })

  it('collapses special characters into single hyphens and trims the ends', () => {
    expect(slugify('  Serce & krążenie: poradnik!  ')).toBe('serce-krazenie-poradnik')
  })

  it('handles uppercase letters', () => {
    expect(slugify('ŁÓDŹ Śródmieście')).toBe('lodz-srodmiescie')
  })
})
