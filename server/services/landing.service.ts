import { eq } from 'drizzle-orm'
import { DEFAULT_LANDING, type LandingPageInput } from '../../shared/schemas/landing'
import { useDb } from '../db'
import { landingPage } from '../db/schema'

const saved = {
  title: landingPage.title,
  description: landingPage.description,
  updatedAt: landingPage.updatedAt,
}

export async function getLandingPage() {
  const row = await useDb().query.landingPage.findFirst({
    columns: { title: true, description: true, updatedAt: true },
  })
  return row ?? { ...DEFAULT_LANDING, updatedAt: null }
}

export async function updateLandingPage(input: LandingPageInput) {
  return useDb().transaction(async (tx) => {
    const current = await tx.query.landingPage.findFirst({ columns: { id: true } })
    const [row] = current
      ? await tx
          .update(landingPage)
          .set(input)
          .where(eq(landingPage.id, current.id))
          .returning(saved)
      : await tx.insert(landingPage).values(input).returning(saved)
    return row!
  })
}
