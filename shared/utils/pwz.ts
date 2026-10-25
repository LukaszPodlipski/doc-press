/** Check digit of a PWZ number, computed from its last six digits. */
export function pwzCheckDigit(digits: string): number {
  let sum = 0
  for (let i = 0; i < 6; i++) {
    sum += Number(digits[i]) * (i + 1)
  }
  return sum % 11
}

// numbers with check digit 0 or 10 are never issued
export function isValidPwz(pwz: string): boolean {
  if (!/^\d{7}$/.test(pwz)) return false
  const check = pwzCheckDigit(pwz.slice(1))
  return check !== 0 && check !== 10 && Number(pwz[0]) === check
}
