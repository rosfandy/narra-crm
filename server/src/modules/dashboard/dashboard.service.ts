import { prisma } from '../../config/database.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { listRecentActivities } from '../activities/activities.service.js'

const RECENT_LIMIT = 20
const UPCOMING_LIMIT = 10

// Open deals are those in a stage that is neither won nor lost.
const openDealWhere = (workspaceId: string) => ({
  ...scopeTo(workspaceId),
  pipelineStage: { isWon: false, isLost: false },
})

export async function getOverview(workspaceId: string) {
  const now = new Date()
  const [contacts, companies, openDeals, wonDeals, overdueTasks] = await Promise.all([
    prisma.contact.count({ where: scopeTo(workspaceId) }),
    prisma.company.count({ where: scopeTo(workspaceId) }),
    prisma.deal.aggregate({ where: openDealWhere(workspaceId), _count: true, _sum: { value: true } }),
    prisma.deal.aggregate({
      where: { ...scopeTo(workspaceId), pipelineStage: { isWon: true } },
      _sum: { value: true },
    }),
    prisma.task.count({
      where: { ...scopeTo(workspaceId), dueDate: { lt: now }, status: { not: 'completed' } },
    }),
  ])
  return {
    contacts,
    companies,
    openDeals: { count: openDeals._count, value: Number(openDeals._sum.value ?? 0) },
    wonValue: Number(wonDeals._sum.value ?? 0),
    overdueTasks,
  }
}

// Every stage is returned, including empty ones, so the UI can draw the full pipeline.
export async function getPipelineSummary(workspaceId: string) {
  const stages = await prisma.pipelineStage.findMany({
    where: scopeTo(workspaceId),
    orderBy: { position: 'asc' },
    select: { id: true, name: true, position: true, isWon: true, isLost: true },
  })
  const totals = await prisma.deal.groupBy({
    by: ['pipelineStageId'],
    where: scopeTo(workspaceId),
    _count: true,
    _sum: { value: true },
  })
  const byStage = new Map(totals.map((t) => [t.pipelineStageId, t]))
  return stages.map((stage) => {
    const total = byStage.get(stage.id)
    return {
      ...stage,
      count: total?._count ?? 0,
      value: Number(total?._sum.value ?? 0),
    }
  })
}

export function getRecentActivities(workspaceId: string) {
  return listRecentActivities(workspaceId, RECENT_LIMIT)
}

export function getUpcomingTasks(workspaceId: string) {
  return prisma.task.findMany({
    where: { ...scopeTo(workspaceId), status: { not: 'completed' }, dueDate: { not: null } },
    orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
    take: UPCOMING_LIMIT,
    select: { id: true, title: true, dueDate: true, priority: true, status: true, contactId: true, dealId: true },
  })
}
