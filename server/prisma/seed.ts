// Demo data for clicking through the app.
//   npm run seed
// Wipes and recreates only the demo user's workspace, so it is safe to run twice.
import bcrypt from 'bcryptjs'
import { prisma } from '../src/config/database.js'
import { recordActivity } from '../src/services/activity-recorder.js'

const DEMO = {
  name: 'Demo User',
  email: 'demo@narra.test',
  password: 'demo1234',
}

const DEFAULT_STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']

const COMPANIES = [
  {
    name: 'Northwind Trading',
    website: 'https://northwind.example',
    industry: 'Distribution',
    phone: '+62 21 5550 1100',
    address: 'Jl. Sudirman 45, Jakarta',
    description: 'Regional distributor for industrial hardware. Long-standing account.',
  },
  {
    name: 'Bluepeak Studio',
    website: 'https://bluepeak.example',
    industry: 'Design',
    phone: '+62 21 5550 2200',
    address: 'Jl. Kemang 8, Jakarta',
    description: 'Brand and product design studio. Referral source for two deals.',
  },
]

const CONTACTS = [
  {
    fullName: 'Sari Wulandari',
    email: 'sari@northwind.example',
    phone: '+62 812 3456 7801',
    jobTitle: 'Procurement Manager',
    leadSource: 'Referral',
    status: 'customer' as const,
    company: 'Northwind Trading',
  },
  {
    fullName: 'Budi Santoso',
    email: 'budi@northwind.example',
    phone: '+62 812 3456 7802',
    jobTitle: 'Operations Lead',
    leadSource: 'Website',
    status: 'prospect' as const,
    company: 'Northwind Trading',
  },
  {
    fullName: 'Maya Kusuma',
    email: 'maya@bluepeak.example',
    phone: '+62 812 3456 7803',
    jobTitle: 'Creative Director',
    leadSource: 'Event',
    status: 'lead' as const,
    company: 'Bluepeak Studio',
  },
  {
    fullName: 'Rizky Pratama',
    email: 'rizky@example.com',
    phone: '+62 812 3456 7804',
    jobTitle: 'Independent Consultant',
    leadSource: 'Cold outreach',
    status: 'inactive' as const,
    company: null,
  },
]

// stage is a stage name; daysFromNow drives the expected close date.
const DEALS = [
  { name: 'Northwind annual renewal', value: 240_000_000, stage: 'Negotiation', daysFromNow: 21, company: 'Northwind Trading', contact: 'Sari Wulandari', description: 'Renewal for the full hardware line. Waiting on legal.' },
  { name: 'Bluepeak brand refresh', value: 85_000_000, stage: 'Proposal', daysFromNow: 35, company: 'Bluepeak Studio', contact: 'Maya Kusuma', description: 'Proposal sent; pitch deck reviewed with the client.' },
  { name: 'Northwind warehouse rollout', value: 410_000_000, stage: 'Qualified', daysFromNow: 60, company: 'Northwind Trading', contact: 'Budi Santoso', description: 'Second site rollout. Needs a technical scoping call.' },
  { name: 'Consulting retainer', value: 30_000_000, stage: 'New', daysFromNow: 90, company: null, contact: 'Rizky Pratama', description: 'Inbound request for a monthly retainer.' },
  { name: 'Bluepeak print campaign', value: 45_000_000, stage: 'Won', daysFromNow: -10, company: 'Bluepeak Studio', contact: 'Maya Kusuma', description: 'Signed. Kickoff scheduled.' },
]

const TASKS = [
  { title: 'Send revised renewal quote', daysFromNow: 2, priority: 'high' as const, status: 'pending' as const, contact: 'Sari Wulandari', deal: 'Northwind annual renewal' },
  { title: 'Book scoping call with Budi', daysFromNow: 5, priority: 'medium' as const, status: 'pending' as const, contact: 'Budi Santoso', deal: 'Northwind warehouse rollout' },
  { title: 'Follow up on Bluepeak proposal', daysFromNow: -3, priority: 'high' as const, status: 'in_progress' as const, contact: 'Maya Kusuma', deal: 'Bluepeak brand refresh' },
  { title: 'Archive old retainer contract', daysFromNow: -20, priority: 'low' as const, status: 'completed' as const, contact: 'Rizky Pratama', deal: null },
]

const NOTES: { contact: string; content: string }[] = [
  { contact: 'Sari Wulandari', content: 'Prefers email over calls. Renewal budget approved internally.' },
  { contact: 'Sari Wulandari', content: 'Asked for a two-year option with a fixed price.' },
  { contact: 'Budi Santoso', content: 'Technical contact for the warehouse rollout. Wants a site visit first.' },
  { contact: 'Maya Kusuma', content: 'Loved the second concept. Decision by end of month.' },
]

function daysFromNow(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d
}

async function main() {
  // Only the demo user is touched, so a real workspace in the same database survives.
  const existing = await prisma.user.findUnique({ where: { email: DEMO.email }, select: { id: true } })
  if (existing) {
    const workspaces = await prisma.workspace.findMany({
      where: { members: { some: { userId: existing.id } } },
      select: { id: true },
    })
    await prisma.workspace.deleteMany({ where: { id: { in: workspaces.map((w) => w.id) } } })
    await prisma.user.delete({ where: { id: existing.id } })
  }

  const passwordHash = await bcrypt.hash(DEMO.password, 12)
  const workspaceId = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({ data: { name: DEMO.name, email: DEMO.email, passwordHash } })
    const workspace = await tx.workspace.create({ data: { name: `${DEMO.name}'s workspace` } })
    await tx.workspaceMember.create({ data: { workspaceId: workspace.id, userId: user.id, role: 'owner' } })
    await tx.pipelineStage.createMany({
      data: DEFAULT_STAGES.map((name, i) => ({
        workspaceId: workspace.id,
        name,
        position: i + 1,
        isWon: name === 'Won',
        isLost: name === 'Lost',
      })),
    })
    return workspace.id
  })

  const user = await prisma.user.findUniqueOrThrow({ where: { email: DEMO.email }, select: { id: true } })
  const ownerId = user.id

  const stages = await prisma.pipelineStage.findMany({ where: { workspaceId } })
  const stageId = (name: string) => {
    const stage = stages.find((s) => s.name === name)
    if (!stage) throw new Error(`Missing pipeline stage: ${name}`)
    return stage.id
  }

  const companyIds = new Map<string, string>()
  for (const company of COMPANIES) {
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.company.create({
        data: {
          workspaceId,
          ownerId,
          name: company.name,
          website: company.website,
          industry: company.industry,
          phone: company.phone,
          address: company.address,
          description: company.description,
        },
      })
      await recordActivity(tx, {
        workspaceId,
        actorId: ownerId,
        entityType: 'company',
        entityId: created.id,
        activityType: 'company_created',
        description: `Company "${created.name}" created`,
      })
      return created
    })
    companyIds.set(row.name, row.id)
  }

  const contactIds = new Map<string, string>()
  for (const contact of CONTACTS) {
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.contact.create({
        data: {
          workspaceId,
          ownerId,
          fullName: contact.fullName,
          email: contact.email,
          phone: contact.phone,
          jobTitle: contact.jobTitle,
          leadSource: contact.leadSource,
          status: contact.status,
          lastInteractionAt: daysFromNow(-2),
          companyId: contact.company ? companyIds.get(contact.company) : null,
        },
      })
      await recordActivity(tx, {
        workspaceId,
        actorId: ownerId,
        entityType: 'contact',
        entityId: created.id,
        activityType: 'contact_created',
        description: `Contact "${created.fullName}" created`,
      })
      return created
    })
    contactIds.set(row.fullName, row.id)
  }

  const dealIds = new Map<string, string>()
  for (const deal of DEALS) {
    const row = await prisma.$transaction(async (tx) => {
      const created = await tx.deal.create({
        data: {
          workspaceId,
          ownerId,
          name: deal.name,
          description: deal.description,
          value: deal.value,
          currency: 'IDR',
          expectedCloseDate: daysFromNow(deal.daysFromNow),
          pipelineStageId: stageId(deal.stage),
          companyId: deal.company ? companyIds.get(deal.company) : null,
          contactId: deal.contact ? contactIds.get(deal.contact) : null,
        },
      })
      await recordActivity(tx, {
        workspaceId,
        actorId: ownerId,
        entityType: 'deal',
        entityId: created.id,
        activityType: 'deal_created',
        description: `Deal "${created.name}" created`,
      })
      return created
    })
    dealIds.set(row.name, row.id)
  }

  for (const task of TASKS) {
    await prisma.$transaction(async (tx) => {
      const created = await tx.task.create({
        data: {
          workspaceId,
          ownerId,
          title: task.title,
          dueDate: daysFromNow(task.daysFromNow),
          priority: task.priority,
          status: task.status,
          completedAt: task.status === 'completed' ? daysFromNow(-15) : null,
          contactId: task.contact ? contactIds.get(task.contact) : null,
          dealId: task.deal ? dealIds.get(task.deal) : null,
        },
      })
      await recordActivity(tx, {
        workspaceId,
        actorId: ownerId,
        entityType: 'task',
        entityId: created.id,
        activityType: 'task_created',
        description: `Task "${created.title}" created`,
      })
    })
  }

  for (const note of NOTES) {
    const contactId = contactIds.get(note.contact)
    if (!contactId) throw new Error(`Missing contact for note: ${note.contact}`)
    await prisma.$transaction(async (tx) => {
      const created = await tx.note.create({
        data: { workspaceId, contactId, authorId: ownerId, content: note.content },
      })
      await recordActivity(tx, {
        workspaceId,
        actorId: ownerId,
        entityType: 'note',
        entityId: created.id,
        activityType: 'note_added',
        description: 'Note added',
      })
    })
  }

  await prisma.user.update({ where: { id: ownerId }, data: { preferences: { theme: 'light', density: 'compact' } } })

  console.log(`Seeded ${COMPANIES.length} companies, ${CONTACTS.length} contacts, ${DEALS.length} deals, ${TASKS.length} tasks, ${NOTES.length} notes.`)
  console.log(`Sign in with ${DEMO.email} / ${DEMO.password}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
