import { describe, expect, it } from 'vitest'
import { isValidPwz, pwzCheckDigit } from '../../shared/utils/pwz'

describe('PWZ number', () => {
  it('computes the check digit from the last six digits', () => {
    // 1·4 + 2·2 + 3·5 + 4·6 + 5·7 + 6·8 = 130, 130 mod 11 = 9
    expect(pwzCheckDigit('425678')).toBe(9)
  })

  it('FR7: accepts a number whose first digit matches the checksum', () => {
    expect(isValidPwz('9425678')).toBe(true)
  })

  it('FR7: rejects a wrong check digit', () => {
    expect(isValidPwz('1425678')).toBe(false)
  })

  it('FR7: rejects numbers that are never issued', () => {
    // 1·1 + 2·1 + 3·1 + 4·1 + 5·1 + 6·1 = 21, 21 mod 11 = 10
    expect(isValidPwz('0111111')).toBe(false)
    expect(isValidPwz('0000000')).toBe(false)
  })

  it('FR7: rejects anything that is not seven digits', () => {
    expect(isValidPwz('942567')).toBe(false)
    expect(isValidPwz('94256781')).toBe(false)
    expect(isValidPwz('94256a8')).toBe(false)
  })
})
