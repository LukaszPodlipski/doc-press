import { describe, expect, it } from 'vitest'
import { slugify } from '../../shared/utils/slugify'

describe('slugify', () => {
  it('usuwa polskie znaki diakrytyczne', () => {
    expect(slugify('Zdrowie dziecka i żółć')).toBe('zdrowie-dziecka-i-zolc')
  })

  it('zamienia znaki specjalne na pojedynczy myślnik i obcina skrajne', () => {
    expect(slugify('  Serce & krążenie: poradnik!  ')).toBe('serce-krazenie-poradnik')
  })

  it('obsługuje wielkie litery', () => {
    expect(slugify('ŁÓDŹ Śródmieście')).toBe('lodz-srodmiescie')
  })
})
