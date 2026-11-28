function polishPlural(count: number) {
  const abs = Math.abs(count)
  if (abs === 1) return 0
  const tens = abs % 100
  const units = abs % 10
  return units >= 2 && units <= 4 && (tens < 12 || tens > 14) ? 1 : 2
}

export default defineI18nConfig(() => ({
  pluralRules: { pl: polishPlural },
  datetimeFormats: {
    pl: {
      date: { dateStyle: 'long' },
      shortDate: { dateStyle: 'medium' },
      dateTime: { dateStyle: 'long', timeStyle: 'short' },
    },
  },
}))
