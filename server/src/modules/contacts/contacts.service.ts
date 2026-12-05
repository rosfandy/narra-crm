import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { dealSelect } from '../deals/deals.service.js'
import { taskSelect } from '../tasks/tasks.service.js'
import { listEntityActivities } from '../../services/activity-feed.js'
import { recordActivity } from '../../services/activity-recorder.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { AppError, notFound } from '../../utils/errors.js'
import { toMeta, toPrismaPage, type PaginationParams } from '../../utils/pagination.js'
import type { CreateContactInput, ListContactsQuery, UpdateContactInput } from './contacts.schemas.js'

const contactSelect = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  jobTitle: true,
  leadSource: true,
  status: true,
  lastInteractionAt: true,
  companyId: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  company: { select: { id: true, name: true } },
} as const

type Db = Prisma.TransactionClient | typeof prisma

// A company id from another workspace is a 422: it arrives in the request body, not the URL.
async function assertCompany(db: Db, workspaceId: string, companyId: string | null | undefined) {
  if (!companyId) return
  const company = await db.company.findFirst({ where: { id: companyId, ...scopeTo(workspaceId) }, select: { id: true } })
  if (!company) throw new AppError(422, 'VALIDATION_ERROR', 'companyId does not exist in this workspace')
}

async function requireContact(db: Db, workspaceId: string, id: string) {
  const contact = await db.contact.findFirst({ where: { id, ...scopeTo(workspaceId) }, select: contactSelect })
  if (!contact) throw notFound('Contact not found')
  return contact
}

export async function listContacts(workspaceId: string, q: ListContactsQuery) {
  const where: Prisma.ContactWhereInput = {
    ...scopeTo(workspaceId),
    ...(q.search ? { fullName: { contains: q.search, mode: 'insensitive' } } : {}),
    ...(q.status ? { status: q.status } : {}),
    ...(q.ownerId ? { ownerId: q.ownerId } : {}),
    ...(q.companyId ? { companyId: q.companyId } : {}),
  }
  const [items, total] = await prisma.$transaction([
    prisma.contact.findMany({
      where,
      orderBy: [{ [q.sortBy]: q.sortOrder }, { id: 'asc' }],
      ...toPrismaPage(q),
      select: contactSelect,
    }),
    prisma.contact.count({ where }),
  ])
  return { items, meta: toMeta(q.page, q.limit, total) }
}

// Detail includes the company name (via contactSelect) and the contact's deals.
export async function getContact(workspaceId: string, id: string) {
  const contact = await requireContact(prisma, workspaceId, id)
  const deals = await prisma.deal.findMany({
    where: { ...scopeTo(workspaceId), contactId: id },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    select: { id: true, name: true, value: true, currency: true, pipelineStage: { select: { name: true } } },
  })
  return { ...contact, deals }
}

export function createContact(workspaceId: string, actorId: string, input: CreateContactInput) {
  return prisma.$transaction(async (tx) => {
    await assertCompany(tx, workspaceId, input.companyId)
    const contact = await tx.contact.create({
      data: { ...input, workspaceId, ownerId: actorId },
      select: contactSelect,
    })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'contact',
      entityId: contact.id,
      activityType: 'contact_created',
      description: `Contact "${contact.fullName}" created`,
    })
    return contact
  })
}

export function updateContact(workspaceId: string, actorId: string, id: string, input: UpdateContactInput) {
  return prisma.$transaction(async (tx) => {
    await requireContact(tx, workspaceId, id)
    await assertCompany(tx, workspaceId, input.companyId)
    const contact = await tx.contact.update({ where: { id }, data: input, select: contactSelect })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'contact',
      entityId: id,
      activityType: 'contact_updated',
      description: `Contact "${contact.fullName}" updated`,
      metadata: { fields: Object.keys(input) },
    })
    return contact
  })
}

// Deals and tasks keep their rows: their contactId is nulled by the FK (onDelete: SetNull).
// Notes are removed with the contact by the FK (onDelete: Cascade).
// shortcut: notes hard-deleted with their contact, upgrade to soft delete when audit requirements appear.
export function deleteContact(workspaceId: string, actorId: string, id: string) {
  return prisma.$transaction(async (tx) => {
    const contact = await requireContact(tx, workspaceId, id)
    await tx.contact.delete({ where: { id } })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'contact',
      entityId: id,
      activityType: 'contact_deleted',
      description: `Contact "${contact.fullName}" deleted`,
    })
  })
}

export async function listContactActivities(workspaceId: string, contactId: string, page: PaginationParams) {
  await requireContact(prisma, workspaceId, contactId)
  return listEntityActivities(workspaceId, 'contact', contactId, page)
}

// Same record shape as GET /deals, filtered to one contact.
export async function listContactDeals(workspaceId: string, contactId: string, page: PaginationParams) {
  await requireContact(prisma, workspaceId, contactId)
  const where: Prisma.DealWhereInput = { ...scopeTo(workspaceId), contactId }
  const [items, total] = await prisma.$transaction([
    prisma.deal.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toPrismaPage(page),
      select: dealSelect,
    }),
    prisma.deal.count({ where }),
  ])
  return { items, meta: toMeta(page.page, page.limit, total) }
}

// Same record shape as GET /tasks, filtered to one contact.
export async function listContactTasks(workspaceId: string, contactId: string, page: PaginationParams) {
  await requireContact(prisma, workspaceId, contactId)
  const where: Prisma.TaskWhereInput = { ...scopeTo(workspaceId), contactId }
  const [items, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
      ...toPrismaPage(page),
      select: taskSelect,
    }),
    prisma.task.count({ where }),
  ])
  return { items, meta: toMeta(page.page, page.limit, total) }
}
