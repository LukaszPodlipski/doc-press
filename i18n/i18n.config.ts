function polishPlural(count: number) {
  const abs = Math.abs(count)
  if (abs === 1) return 0
  const tens = abs % 100
  const units = abs % 10
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? 1 : 2
}

// fixed zone, otherwise SSR on a UTC server and hydration in the reader's browser render different days
const timeZone = 'Europe/Warsaw'

export default defineI18nConfig(() => ({
  pluralRules: { pl: polishPlural },
  datetimeFormats: {
    pl: {
      date: { dateStyle: 'long', timeZone },
      shortDate: { dateStyle: 'medium', timeZone },
      dateTime: { dateStyle: 'long', timeStyle: 'short', timeZone },
    },
  },
}))
