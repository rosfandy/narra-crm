import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { recordActivity } from '../../services/activity-recorder.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { AppError, notFound } from '../../utils/errors.js'
import { toMeta, toPrismaPage } from '../../utils/pagination.js'
import type { CreateTaskInput, ListTasksQuery, UpdateTaskInput } from './tasks.schemas.js'

export const taskSelect = {
  id: true,
  title: true,
  description: true,
  dueDate: true,
  priority: true,
  status: true,
  completedAt: true,
  ownerId: true,
  contactId: true,
  dealId: true,
  createdAt: true,
  updatedAt: true,
} as const

type Db = Prisma.TransactionClient | typeof prisma

// Contact and deal ids come from the request body, so a foreign id is a 422.
async function assertReferences(db: Db, workspaceId: string, refs: { contactId?: string | null; dealId?: string | null }) {
  if (refs.contactId) {
    const contact = await db.contact.findFirst({ where: { id: refs.contactId, ...scopeTo(workspaceId) }, select: { id: true } })
    if (!contact) throw new AppError(422, 'VALIDATION_ERROR', 'contactId does not exist in this workspace')
  }
  if (refs.dealId) {
    const deal = await db.deal.findFirst({ where: { id: refs.dealId, ...scopeTo(workspaceId) }, select: { id: true } })
    if (!deal) throw new AppError(422, 'VALIDATION_ERROR', 'dealId does not exist in this workspace')
  }
}

async function requireTask(db: Db, workspaceId: string, id: string) {
  const task = await db.task.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: taskSelect })
  if (!task) throw notFound('Task not found')
  return task
}

export async function listTasks(workspaceId: string, q: ListTasksQuery) {
  const dueFilter: Prisma.DateTimeNullableFilter = {
    ...(q.dueBefore ? { lt: q.dueBefore } : {}),
    ...(q.dueAfter ? { gt: q.dueAfter } : {}),
    ...(q.overdue ? { lt: new Date() } : {}),
  }
  const where: Prisma.TaskWhereInput = {
    ...scopeTo(workspaceId),
    ...(q.status ? { status: q.status } : {}),
    ...(q.priority ? { priority: q.priority } : {}),
    ...(q.ownerId ? { ownerId: q.ownerId } : {}),
    ...(q.contactId ? { contactId: q.contactId } : {}),
    ...(q.dealId ? { dealId: q.dealId } : {}),
    ...(Object.keys(dueFilter).length ? { dueDate: dueFilter } : {}),
    ...(q.overdue ? { status: { not: 'completed' } } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
      ...toPrismaPage(q),
      select: taskSelect,
    }),
    prisma.task.count({ where }),
  ])
  return { items, meta: toMeta(q.page, q.limit, total) }
}

export function getTask(workspaceId: string, id: string) {
  return requireTask(prisma, workspaceId, id)
}

export function createTask(workspaceId: string, actorId: string, input: CreateTaskInput) {
  return prisma.$transaction(async (tx) => {
    await assertReferences(tx, workspaceId, input)
    const completedAt = input.status === 'completed' ? new Date() : null
    const task = await tx.task.create({
      data: { ...input, workspaceId, ownerId: actorId, completedAt },
      select: taskSelect,
    })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'task',
      entityId: task.id,
      activityType: 'task_created',
      description: `Task "${task.title}" created`,
    })
    return task
  })
}

export function updateTask(workspaceId: string, actorId: string, id: string, input: UpdateTaskInput) {
  return prisma.$transaction(async (tx) => {
    await requireTask(tx, workspaceId, id)
    await assertReferences(tx, workspaceId, input)
    const task = await tx.task.update({ where: { id }, data: input, select: taskSelect })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'task',
      entityId: id,
      activityType: 'task_updated',
      description: `Task "${task.title}" updated`,
      metadata: { fields: Object.keys(input) },
    })
    return task
  })
}

export function deleteTask(workspaceId: string, actorId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const task = await requireTask(tx, workspaceId, id)
    await tx.task.delete({ where: { id } })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'task',
      entityId: id,
      activityType: 'task_deleted',
      description: `Task "${task.title}" deleted`,
    })
  })
}

// Sets completedAt on complete and clears it on reopen, writing one activity per change.
export function setTaskCompletion(workspaceId: string, actorId: string, id: string, complete: boolean) {
  return prisma.$transaction(async (tx) => {
    const current = await requireTask(tx, workspaceId, id)
    const task = await tx.task.update({
      where: { id },
      data: complete
        ? { status: 'completed', completedAt: new Date() }
        : { status: 'pending', completedAt: null },
      select: taskSelect,
    })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'task',
      entityId: id,
      activityType: complete ? 'task_completed' : 'task_reopened',
      description: `Task "${current.title}" ${complete ? 'completed' : 'reopened'}`,
    })
    return task
  })
}
