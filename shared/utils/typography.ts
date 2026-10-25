// \s also matches a nbsp, so "i w domu" binds in one pass
const SHORT_WORD = /(?<=^|\s)([aiouwz]) +/giu

/**
 * Glues single-letter Polish words (a, i, o, u, w, z) to the next word with a non-breaking space,
 * so they never end a line. Used for headings and admin-entered titles.
 */
export function bindShortWords(text: string): string {
  return text.replace(SHORT_WORD, '$1\u00A0')
}

/** Keeps an academic title such as "dr hab. n. med." on one line with the first name. */
export function bindTitle(title: string, name: string): string {
  return `${title.replaceAll(' ', '\u00A0')}\u00A0${name}`
}
