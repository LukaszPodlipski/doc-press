import { listTaxonomy } from '../../services/taxonomy.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['doctor', 'admin'])
  return listTaxonomy()
})
