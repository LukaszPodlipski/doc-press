const FOLDED: Record<string, string> = {
  ą: 'a',
  ć: 'c',
  ę: 'e',
  ł: 'l',
  ń: 'n',
  ó: 'o',
  ś: 's',
  ź: 'z',
  ż: 'z',
}

/** Lowercases and drops Polish diacritics, so "Ciśnienie" and "cisnienie" match. */
export function foldForSearch(text: string) {
  return text.toLowerCase().replace(/[ąćęłńóśźż]/g, (letter) => FOLDED[letter]!)
}
