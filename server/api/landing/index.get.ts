import { getLandingPage } from '../../services/landing.service'

export default defineEventHandler(async () => {
  const { title, description } = await getLandingPage()
  return { title, description }
})
