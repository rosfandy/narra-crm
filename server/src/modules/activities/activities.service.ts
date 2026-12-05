import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { toMeta, toPrismaPage } from '../../utils/pagination.js'
import type { ListActivitiesQuery } from './activities.schemas.js'

const activitySelect = {
  id: true,
  entityType: true,
  entityId: true,
  activityType: true,
  description: true,
  metadata: true,
  actorId: true,
  createdAt: true,
} as const

export async function listActivities(workspaceId: string, q: ListActivitiesQuery) {
  const where: Prisma.ActivityWhereInput = {
    ...scopeTo(workspaceId),
    ...(q.entityType ? { entityType: q.entityType } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toPrismaPage(q),
      select: activitySelect,
    }),
    prisma.activity.count({ where }),
  ])
  return { items, meta: toMeta(q.page, q.limit, total) }
}

export function listRecentActivities(workspaceId: string, limit: number) {
  return prisma.activity.findMany({
    where: scopeTo(workspaceId),
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: limit,
    select: activitySelect,
  })
}
