import { landingPageSchema } from '../../../../../shared/schemas/landing'
import { updateLandingPage } from '../../../../services/landing.service'

export default defineEventHandler(async (event) => {
  await requireRole(event, ['admin'])
  const input = await readBodyWith(event, landingPageSchema)
  return updateLandingPage(input)
})
