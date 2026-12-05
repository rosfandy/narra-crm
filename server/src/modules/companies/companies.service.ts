import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { listEntityActivities } from '../../services/activity-feed.js'
import { recordActivity } from '../../services/activity-recorder.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { notFound } from '../../utils/errors.js'
import { toMeta, toPrismaPage, type PaginationParams } from '../../utils/pagination.js'
import type { CreateCompanyInput, ListCompaniesQuery, UpdateCompanyInput } from './companies.schemas.js'

const companySelect = {
  id: true,
  name: true,
  website: true,
  industry: true,
  description: true,
  phone: true,
  address: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
} as const

// Every lookup goes through the workspace scope, so another workspace's id reads as "not found".
async function requireCompany(db: Prisma.TransactionClient, workspaceId: string, id: string) {
  const company = await db.company.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: companySelect })
  if (!company) throw notFound('Company not found')
  return company
}

export async function listCompanies(workspaceId: string, q: ListCompaniesQuery) {
  const where: Prisma.CompanyWhereInput = {
    ...scopeTo(workspaceId),
    ...(q.search ? { name: { contains: q.search, mode: 'insensitive' } } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      // Secondary id sort keeps pages stable when names or timestamps tie.
      orderBy: [{ [q.sortBy]: q.sortOrder }, { id: 'asc' }],
      ...toPrismaPage(q),
      select: companySelect,
    }),
    prisma.company.count({ where }),
  ])
  return { items, meta: toMeta(q.page, q.limit, total) }
}

export function getCompany(workspaceId: string, id: string) {
  return requireCompany(prisma, workspaceId, id)
}

export function createCompany(workspaceId: string, actorId: string, input: CreateCompanyInput) {
  return prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: { ...input, workspaceId, ownerId: actorId },
      select: companySelect,
    })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'company',
      entityId: company.id,
      activityType: 'company_created',
      description: `Company "${company.name}" created`,
    })
    return company
  })
}

export function updateCompany(workspaceId: string, actorId: string, id: string, input: UpdateCompanyInput) {
  return prisma.$transaction(async (tx) => {
    await requireCompany(tx, workspaceId, id)
    const company = await tx.company.update({ where: { id }, data: input, select: companySelect })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'company',
      entityId: id,
      activityType: 'company_updated',
      description: `Company "${company.name}" updated`,
      metadata: { fields: Object.keys(input) },
    })
    return company
  })
}

export function deleteCompany(workspaceId: string, actorId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const company = await requireCompany(tx, workspaceId, id)
    // Contacts and deals keep their rows: their company_id is nulled by the FK (onDelete: SetNull) in this transaction.
    await tx.company.delete({ where: { id } })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'company',
      entityId: id,
      activityType: 'company_deleted',
      description: `Company "${company.name}" deleted`,
    })
  })
}

export async function listCompanyContacts(workspaceId: string, companyId: string, page: PaginationParams) {
  await requireCompany(prisma, workspaceId, companyId)
  const where: Prisma.ContactWhereInput = { ...scopeTo(workspaceId), companyId }
  const [items, total] = await prisma.$transaction([
    prisma.contact.findMany({
      where,
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      ...toPrismaPage(page),
      select: { id: true, fullName: true, email: true, jobTitle: true, status: true, lastInteractionAt: true },
    }),
    prisma.contact.count({ where }),
  ])
  return { items, meta: toMeta(page.page, page.limit, total) }
}

export async function listCompanyDeals(workspaceId: string, companyId: string, page: PaginationParams) {
  await requireCompany(prisma, workspaceId, companyId)
  const where: Prisma.DealWhereInput = { ...scopeTo(workspaceId), companyId }
  const [items, total] = await prisma.$transaction([
    prisma.deal.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toPrismaPage(page),
      select: {
        id: true,
        name: true,
        value: true,
        currency: true,
        expectedCloseDate: true,
        pipelineStage: { select: { name: true, position: true } },
      },
    }),
    prisma.deal.count({ where }),
  ])
  return { items, meta: toMeta(page.page, page.limit, total) }
}

export async function listCompanyActivities(workspaceId: string, companyId: string, page: PaginationParams) {
  await requireCompany(prisma, workspaceId, companyId)
  return listEntityActivities(workspaceId, 'company', companyId, page)
}
