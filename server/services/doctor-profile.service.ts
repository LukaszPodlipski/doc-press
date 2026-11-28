import { and, eq, inArray, ne } from 'drizzle-orm'
import type { DoctorProfileUpdateInput } from '../../shared/schemas/user'
import { useDb, type Tx } from '../db'
import {
  doctorProfileSpecializations,
  doctorProfiles,
  doctorSpecializations,
  users,
} from '../db/schema'

async function requireProfile(tx: Tx, userId: string) {
  const profile = await tx.query.doctorProfiles.findFirst({
    columns: { id: true },
    where: eq(doctorProfiles.userId, userId),
  })
  if (!profile) {
    throw createError({ statusCode: 404, statusMessage: 'Doctor profile not found' })
  }
  return profile
}

export async function updateDoctorProfile(userId: string, input: DoctorProfileUpdateInput) {
  await useDb().transaction(async (tx) => {
    const profile = await requireProfile(tx, userId)

    const pwzTaken = await tx.$count(
      doctorProfiles,
      and(eq(doctorProfiles.pwzNumber, input.pwzNumber), ne(doctorProfiles.id, profile.id)),
    )
    if (pwzTaken) {
      throw createError({
        statusCode: 409,
        statusMessage: 'PWZ number already in use',
        data: { field: 'pwzNumber' },
      })
    }
    const known = await tx.$count(
      doctorSpecializations,
      inArray(doctorSpecializations.id, input.specializationIds),
    )
    if (known !== input.specializationIds.length) {
      throw createError({ statusCode: 422, statusMessage: 'Unknown specialization' })
    }

    await tx
      .update(users)
      .set({ firstName: input.firstName, lastName: input.lastName })
      .where(eq(users.id, userId))
    await tx
      .update(doctorProfiles)
      .set({ title: input.title, pwzNumber: input.pwzNumber, bio: input.bio })
      .where(eq(doctorProfiles.id, profile.id))
    await tx
      .delete(doctorProfileSpecializations)
      .where(eq(doctorProfileSpecializations.doctorProfileId, profile.id))
    await tx.insert(doctorProfileSpecializations).values(
      input.specializationIds.map((specializationId) => ({
        doctorProfileId: profile.id,
        specializationId,
      })),
    )
  })
}
