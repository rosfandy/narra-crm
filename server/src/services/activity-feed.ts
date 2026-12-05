import { prisma } from '../config/database.js'
import { toMeta, toPrismaPage, type PaginationParams } from '../utils/pagination.js'
import type { ActivityInput } from './activity-recorder.js'
import { scopeTo } from './workspace-scope.js'

// Callers must confirm the entity belongs to the workspace before calling this.
export async function listEntityActivities(
  workspaceId: string,
  entityType: ActivityInput['entityType'],
  entityId: string,
  page: PaginationParams,
) {
  const where = { ...scopeTo(workspaceId), entityType, entityId }
  const [items, total] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toPrismaPage(page),
      select: { id: true, activityType: true, description: true, metadata: true, actorId: true, createdAt: true },
    }),
    prisma.activity.count({ where }),
  ])
  return { items, meta: toMeta(page.page, page.limit, total) }
}
