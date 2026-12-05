import { prisma } from '../../config/database.js'
import { scopeTo } from '../workspace-scope.js'
import { notFound } from '../../utils/errors.js'

// Every record returned here is a CRM fact. The prompt tells the model to cite these ids as sources.
export interface CustomerContext {
  contact: { id: string; fullName: string; jobTitle: string | null; status: string; leadSource: string | null; company: string | null }
  notes: { id: string; content: string; createdAt: string }[]
  deals: { id: string; name: string; value: string; stage: string }[]
  activities: { id: string; description: string; createdAt: string }[]
}

// Notes are capped so one long history cannot exhaust the model's context window.
const NOTE_LIMIT = 20
const ACTIVITY_LIMIT = 20

export async function buildCustomerContext(workspaceId: string, contactId: string): Promise<CustomerContext> {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, ...scopeTo(workspaceId) },
    select: {
      id: true,
      fullName: true,
      jobTitle: true,
      status: true,
      leadSource: true,
      company: { select: { name: true } },
    },
  })
  if (!contact) throw notFound('Contact not found')

  const [notes, deals, activities] = await Promise.all([
    prisma.note.findMany({
      where: { ...scopeTo(workspaceId), contactId },
      orderBy: { createdAt: 'desc' },
      take: NOTE_LIMIT,
      select: { id: true, content: true, createdAt: true },
    }),
    prisma.deal.findMany({
      where: { ...scopeTo(workspaceId), contactId },
      select: { id: true, name: true, value: true, pipelineStage: { select: { name: true } } },
    }),
    prisma.activity.findMany({
      where: { ...scopeTo(workspaceId), entityType: 'contact', entityId: contactId },
      orderBy: { createdAt: 'desc' },
      take: ACTIVITY_LIMIT,
      select: { id: true, description: true, createdAt: true },
    }),
  ])

  return {
    contact: {
      id: contact.id,
      fullName: contact.fullName,
      jobTitle: contact.jobTitle,
      status: contact.status,
      leadSource: contact.leadSource,
      company: contact.company?.name ?? null,
    },
    notes: notes.map((n) => ({ id: n.id, content: n.content, createdAt: n.createdAt.toISOString() })),
    deals: deals.map((d) => ({ id: d.id, name: d.name, value: d.value.toString(), stage: d.pipelineStage.name })),
    activities: activities.map((a) => ({ id: a.id, description: a.description, createdAt: a.createdAt.toISOString() })),
  }
}
