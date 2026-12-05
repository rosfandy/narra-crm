import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { AppError, notFound } from '../../utils/errors.js'
import type { CreateStageInput, UpdateStageInput } from './pipeline.schemas.js'

const stageSelect = { id: true, name: true, position: true, isWon: true, isLost: true } as const

export function listStages(workspaceId: string, db: Prisma.TransactionClient | typeof prisma = prisma) {
  return db.pipelineStage.findMany({
    where: scopeTo(workspaceId),
    orderBy: { position: 'asc' },
    select: stageSelect,
  })
}

export async function createStage(workspaceId: string, input: CreateStageInput) {
  return prisma.$transaction(async (tx) => {
    // Append after the last stage; the unique (workspaceId, position) constraint keeps this safe.
    const last = await tx.pipelineStage.findFirst({
      where: scopeTo(workspaceId),
      orderBy: { position: 'desc' },
      select: { position: true },
    })
    return tx.pipelineStage.create({
      data: { ...input, workspaceId, position: (last?.position ?? 0) + 1 },
      select: stageSelect,
    })
  })
}

export async function updateStage(workspaceId: string, id: string, input: UpdateStageInput) {
  const existing = await prisma.pipelineStage.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: { id: true } })
  if (!existing) throw notFound('Stage not found')
  return prisma.pipelineStage.update({ where: { id }, data: input, select: stageSelect })
}

export async function deleteStage(workspaceId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const stage = await tx.pipelineStage.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: { id: true } })
    if (!stage) throw notFound('Stage not found')

    const dealCount = await tx.deal.count({ where: { pipelineStageId: id } })
    if (dealCount > 0) {
      throw new AppError(409, 'CONFLICT', 'Stage still has deals; move them before deleting it', [{ dealCount }])
    }
    await tx.pipelineStage.delete({ where: { id } })
  })
}

// The ids must be exactly this workspace's stage set, so no stage is silently dropped or moved across workspaces.
export async function reorderStages(workspaceId: string, stageIds: string[]) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.pipelineStage.findMany({ where: scopeTo(workspaceId), select: { id: true } })
    const currentIds = new Set(current.map((s) => s.id))
    const requested = new Set(stageIds)
    const matches =
      stageIds.length === requested.size && stageIds.length === currentIds.size && stageIds.every((id) => currentIds.has(id))
    if (!matches) {
      throw new AppError(422, 'VALIDATION_ERROR', 'stageIds must list every stage in the workspace exactly once')
    }

    // Two-phase update: positions are unique, so first park them past the range, then assign the final values.
    const offset = stageIds.length
    await tx.pipelineStage.updateMany({ where: scopeTo(workspaceId), data: { position: { increment: offset } } })
    for (const [i, id] of stageIds.entries()) {
      await tx.pipelineStage.update({ where: { id }, data: { position: i + 1 } })
    }
    return listStages(workspaceId, tx)
  })
}
