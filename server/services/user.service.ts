import type { User } from '#auth-utils'
import { desc, eq, inArray, type SQL } from 'drizzle-orm'
import type { CreateUserInput } from '../../shared/schemas/user'
import { useDb, type Tx } from '../db'
import {
  doctorProfileSpecializations,
  doctorProfiles,
  doctorSpecializations,
  users,
} from '../db/schema'

const collator = new Intl.Collator('pl')

function queryUsers(where?: SQL) {
  return useDb().query.users.findMany({
    columns: { passwordHash: false },
    with: {
      doctorProfile: {
        columns: { userId: false },
        with: {
          specializations: { with: { specialization: { columns: { id: true, name: true } } } },
        },
      },
    },
    where,
    orderBy: desc(users.createdAt),
  })
}

function toListItem({ doctorProfile, ...user }: Awaited<ReturnType<typeof queryUsers>>[number]) {
  if (!doctorProfile) return { ...user, doctorProfile: null }
  const specializations = doctorProfile.specializations
    .map(({ specialization }) => specialization)
    .sort((a, b) => collator.compare(a.name, b.name))
  return { ...user, doctorProfile: { ...doctorProfile, specializations } }
}

export async function listUsers() {
  return (await queryUsers()).map(toListItem)
}

async function findUser(id: string) {
  const [user] = await queryUsers(eq(users.id, id))
  return toListItem(user!)
}

export async function listSpecializations() {
  const rows = await useDb().query.doctorSpecializations.findMany({
    columns: { id: true, name: true },
  })
  return rows.sort((a, b) => collator.compare(a.name, b.name))
}

async function assertAvailable(tx: Tx, input: CreateUserInput) {
  const email = await tx.query.users.findFirst({
    columns: { id: true },
    where: eq(users.email, input.email),
  })
  if (email) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Email already in use',
      data: { field: 'email' },
    })
  }
  if (input.role !== 'doctor') return

  const pwz = await tx.query.doctorProfiles.findFirst({
    columns: { id: true },
    where: eq(doctorProfiles.pwzNumber, input.pwzNumber),
  })
  if (pwz) {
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
}

export async function createUser(input: CreateUserInput) {
  const passwordHash = await hashPassword(input.password)

  const id = await useDb().transaction(async (tx) => {
    await assertAvailable(tx, input)

    const [user] = await tx
      .insert(users)
      .values({
        email: input.email,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
      })
      .returning({ id: users.id })
    if (input.role === 'doctor') {
      const [profile] = await tx
        .insert(doctorProfiles)
        .values({
          userId: user!.id,
          title: input.title,
          pwzNumber: input.pwzNumber,
          bio: input.bio,
        })
        .returning({ id: doctorProfiles.id })
      await tx.insert(doctorProfileSpecializations).values(
        input.specializationIds.map((specializationId) => ({
          doctorProfileId: profile!.id,
          specializationId,
        })),
      )
    }
    return user!.id
  })
  return findUser(id)
}

export async function setUserActive(actor: User, id: string, isActive: boolean) {
  if (id === actor.id && !isActive) {
    throw createError({ statusCode: 409, statusMessage: 'Cannot deactivate your own account' })
  }
  const [updated] = await useDb()
    .update(users)
    .set({ isActive })
    .where(eq(users.id, id))
    .returning({ id: users.id })
  if (!updated) {
    throw createError({ statusCode: 404, statusMessage: 'User not found' })
  }
  return findUser(id)
}
