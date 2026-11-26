const rules = new Intl.PluralRules('pl')

export function pluralize(count: number, [one, few, many]: [string, string, string]) {
  const form = rules.select(count)
  return `${count} ${form === 'one' ? one : form === 'few' ? few : many}`
}
