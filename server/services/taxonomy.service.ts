import { useDb } from '../db'

const collator = new Intl.Collator('pl')
const byName = (a: { name: string }, b: { name: string }) => collator.compare(a.name, b.name)

export async function listTaxonomy() {
  const db = useDb()
  const [categories, tags] = await Promise.all([
    db.query.articleCategories.findMany({ columns: { id: true, name: true } }),
    db.query.articleTags.findMany({ columns: { id: true, name: true } }),
  ])
  return { categories: categories.sort(byName), tags: tags.sort(byName) }
}
