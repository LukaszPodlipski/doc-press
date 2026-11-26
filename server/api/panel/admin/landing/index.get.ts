import { getLandingPage } from '../../../../services/landing.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  return getLandingPage()
})
