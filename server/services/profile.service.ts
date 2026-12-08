import type { User } from '#auth-utils'
import { and, eq, isNull } from 'drizzle-orm'
import type {
  AccountNameInput,
  DoctorProfileUpdateInput,
  OwnProfileInput,
} from '../../shared/schemas/user'
import { useDb } from '../db'
import { doctorProfiles, users } from '../db/schema'
import { updateDoctorProfile } from './doctor-profile.service'
import { deleteMedia, storeAvatar } from './media.service'

const collator = new Intl.Collator('pl')

export async function getUserProfile(userId: string) {
  const row = await useDb().query.users.findFirst({
    columns: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      avatarUrl: true,
      isActive: true,
    },
    with: {
      doctorProfile: {
        columns: { id: true, title: true, pwzNumber: true, bio: true },
        with: {
          specializations: { with: { specialization: { columns: { id: true, name: true } } } },
        },
      },
    },
    where: and(eq(users.id, userId), isNull(users.deletedAt)),
  })
  if (!row) throw createError({ statusCode: 404, statusMessage: 'User not found' })

  const { doctorProfile, ...account } = row
  if (!doctorProfile) return { ...account, doctor: null }
  const { specializations, ...doctor } = doctorProfile
  return {
    ...account,
    doctor: {
      ...doctor,
      specializations: specializations
        .map(({ specialization }) => specialization)
        .sort((a, b) => collator.compare(a.name, b.name)),
    },
  }
}

export async function updateUserProfile(
  userId: string,
  input: AccountNameInput | DoctorProfileUpdateInput,
) {
  if ('pwzNumber' in input) {
    await updateDoctorProfile(userId, input)
  } else {
    await useDb()
      .update(users)
      .set({ firstName: input.firstName, lastName: input.lastName })
      .where(eq(users.id, userId))
  }
  return getUserProfile(userId)
}

// title, PWZ and specializations stay with the admin, a doctor only adds the bio
export async function updateOwnProfile(user: User, { firstName, lastName, bio }: OwnProfileInput) {
  await useDb().transaction(async (tx) => {
    await tx.update(users).set({ firstName, lastName }).where(eq(users.id, user.id))
    if (user.role === 'doctor') {
      await tx.update(doctorProfiles).set({ bio }).where(eq(doctorProfiles.userId, user.id))
    }
  })
  return getUserProfile(user.id)
}

async function setAvatar(userId: string, avatarUrl: string | null) {
  const previous = await useDb().transaction(async (tx) => {
    const user = await tx.query.users.findFirst({
      columns: { avatarUrl: true },
      where: and(eq(users.id, userId), isNull(users.deletedAt)),
    })
    if (!user) throw createError({ statusCode: 404, statusMessage: 'User not found' })
    await tx.update(users).set({ avatarUrl }).where(eq(users.id, userId))
    return user.avatarUrl
  })
  await deleteMedia(previous)
  return { avatarUrl }
}

export async function replaceAvatar(userId: string, file: Buffer) {
  const avatarUrl = await storeAvatar(file)
  try {
    return await setAvatar(userId, avatarUrl)
  } catch (error) {
    await deleteMedia(avatarUrl)
    throw error
  }
}

export function removeAvatar(userId: string) {
  return setAvatar(userId, null)
}
