import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { listEntityActivities } from '../../services/activity-feed.js'
import { recordActivity } from '../../services/activity-recorder.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { AppError, notFound } from '../../utils/errors.js'
import { toMeta, toPrismaPage, type PaginationParams } from '../../utils/pagination.js'
import type { CreateDealInput, ListDealsQuery, UpdateDealInput } from './deals.schemas.js'

export const dealSelect = {
  id: true,
  name: true,
  description: true,
  value: true,
  currency: true,
  expectedCloseDate: true,
  contactId: true,
  companyId: true,
  ownerId: true,
  pipelineStageId: true,
  createdAt: true,
  updatedAt: true,
  pipelineStage: { select: { id: true, name: true, position: true, isWon: true, isLost: true } },
} as const

type Db = Prisma.TransactionClient | typeof prisma

// Every reference a deal points at must belong to the same workspace. A foreign id is a 422, not a 404,
// because it is part of the request body rather than the URL.
async function assertReferences(
  db: Db,
  workspaceId: string,
  refs: { pipelineStageId?: string | null; contactId?: string | null; companyId?: string | null },
) {
  const checks: Array<Promise<unknown>> = []
  if (refs.pipelineStageId) {
    checks.push(
      db.pipelineStage.findFirst({ where: { id: refs.pipelineStageId, ...scopeTo(workspaceId) }, select: { id: true } }).then((r) => {
        if (!r) throw new AppError(422, 'VALIDATION_ERROR', 'pipelineStageId does not exist in this workspace')
      }),
    )
  }
  if (refs.contactId) {
    checks.push(
      db.contact.findFirst({ where: { id: refs.contactId, ...scopeTo(workspaceId) }, select: { id: true } }).then((r) => {
        if (!r) throw new AppError(422, 'VALIDATION_ERROR', 'contactId does not exist in this workspace')
      }),
    )
  }
  if (refs.companyId) {
    checks.push(
      db.company.findFirst({ where: { id: refs.companyId, ...scopeTo(workspaceId) }, select: { id: true } }).then((r) => {
        if (!r) throw new AppError(422, 'VALIDATION_ERROR', 'companyId does not exist in this workspace')
      }),
    )
  }
  await Promise.all(checks)
}

async function requireDeal(db: Db, workspaceId: string, id: string) {
  const deal = await db.deal.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: dealSelect })
  if (!deal) throw notFound('Deal not found')
  return deal
}

export async function listDeals(workspaceId: string, q: ListDealsQuery) {
  const where: Prisma.DealWhereInput = {
    ...scopeTo(workspaceId),
    ...(q.pipelineStageId ? { pipelineStageId: q.pipelineStageId } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.deal.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toPrismaPage(q),
      select: dealSelect,
    }),
    prisma.deal.count({ where }),
  ])
  return { items, meta: toMeta(q.page, q.limit, total) }
}

// Returns the associated contact and company alongside the deal.
export async function getDeal(workspaceId: string, id: string) {
  const deal = await requireDeal(prisma, workspaceId, id)
  const [contact, company] = await Promise.all([
    deal.contactId
      ? prisma.contact.findFirst({
          where: { id: deal.contactId, ...scopeTo(workspaceId) },
          select: { id: true, fullName: true, email: true },
        })
      : null,
    deal.companyId
      ? prisma.company.findFirst({
          where: { id: deal.companyId, ...scopeTo(workspaceId) },
          select: { id: true, name: true },
        })
      : null,
  ])
  return { ...deal, contact, company }
}

export function createDeal(workspaceId: string, actorId: string, input: CreateDealInput) {
  return prisma.$transaction(async (tx) => {
    await assertReferences(tx, workspaceId, input)
    const deal = await tx.deal.create({
      data: { ...input, workspaceId, ownerId: actorId },
      select: dealSelect,
    })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'deal',
      entityId: deal.id,
      activityType: 'deal_created',
      description: `Deal "${deal.name}" created`,
    })
    return deal
  })
}

export function updateDeal(workspaceId: string, actorId: string, id: string, input: UpdateDealInput) {
  return prisma.$transaction(async (tx) => {
    await requireDeal(tx, workspaceId, id)
    await assertReferences(tx, workspaceId, input)
    const deal = await tx.deal.update({ where: { id }, data: input, select: dealSelect })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'deal',
      entityId: id,
      activityType: 'deal_updated',
      description: `Deal "${deal.name}" updated`,
      metadata: { fields: Object.keys(input) },
    })
    return deal
  })
}

export function deleteDeal(workspaceId: string, actorId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const deal = await requireDeal(tx, workspaceId, id)
    await tx.deal.delete({ where: { id } })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'deal',
      entityId: id,
      activityType: 'deal_deleted',
      description: `Deal "${deal.name}" deleted`,
    })
  })
}

// Won and Lost are terminal: a deal in one cannot move to another stage.
// shortcut: no reopen endpoint, terminal state enforced by the stage flags only, add a reopen action when users need to recover a lost deal.
export function changeDealStage(workspaceId: string, actorId: string, id: string, pipelineStageId: string) {
  return prisma.$transaction(async (tx) => {
    const deal = await requireDeal(tx, workspaceId, id)
    if (deal.pipelineStageId === pipelineStageId) return deal

    const target = await tx.pipelineStage.findFirst({
      where: { id: pipelineStageId, ...scopeTo(workspaceId) },
      select: { id: true, name: true },
    })
    if (!target) throw new AppError(422, 'VALIDATION_ERROR', 'pipelineStageId does not exist in this workspace')

    if (deal.pipelineStage.isWon || deal.pipelineStage.isLost) {
      throw new AppError(409, 'CONFLICT', `Deal is already ${deal.pipelineStage.isWon ? 'won' : 'lost'} and cannot change stage`)
    }

    const updated = await tx.deal.update({ where: { id }, data: { pipelineStageId }, select: dealSelect })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'deal',
      entityId: id,
      activityType: 'deal_stage_changed',
      description: `Deal "${deal.name}" moved from ${deal.pipelineStage.name} to ${target.name}`,
      metadata: { fromStageId: deal.pipelineStageId, toStageId: pipelineStageId },
    })
    return updated
  })
}

export function listDealActivities(workspaceId: string, dealId: string, page: PaginationParams) {
  return requireDeal(prisma, workspaceId, dealId).then(() => listEntityActivities(workspaceId, 'deal', dealId, page))
}
