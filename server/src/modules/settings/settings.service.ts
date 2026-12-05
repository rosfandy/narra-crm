import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { AppError, notFound } from '../../utils/errors.js'
import type { UpdatePreferencesInput, UpdateProfileInput } from './settings.schemas.js'

const profileSelect = { id: true, name: true, email: true, avatarUrl: true, preferences: true, updatedAt: true } as const

export async function getProfile(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: profileSelect })
  if (!user) throw notFound('User not found')
  return user
}

// Returns an empty object rather than 404 for a user who never saved preferences.
export async function getPreferences(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { preferences: true } })
  if (!user) throw notFound('User not found')
  return user.preferences ?? {}
}

export async function updateProfile(userId: string, input: UpdateProfileInput) {
  const current = await prisma.user.findUnique({ where: { id: userId }, select: { email: true } })
  if (!current) throw notFound('User not found')

  // Email may be sent as its current value, but a different one is rejected rather than silently ignored.
  if (input.email !== undefined && input.email !== current.email) {
    throw new AppError(422, 'VALIDATION_ERROR', 'Email cannot be changed after registration')
  }

  const { email: _sameEmail, ...data } = input
  return prisma.user.update({ where: { id: userId }, data, select: profileSelect })
}

// Shallow merge: keys not in the patch are kept. A null value removes that key.
export async function updatePreferences(userId: string, patch: UpdatePreferencesInput) {  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { preferences: true } })
    if (!user) throw notFound('User not found')

    const merged: Record<string, unknown> = { ...(user.preferences as Record<string, unknown>) }
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) delete merged[key]
      else merged[key] = value
    }

    const updated = await tx.user.update({
      where: { id: userId },
      data: { preferences: merged as Prisma.InputJsonObject },
      select: { preferences: true },
    })
    return updated.preferences
  })
}
