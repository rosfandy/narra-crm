import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/contacts'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  const agent = await loginAgent(app, email)
  const owner = await prisma.user.findUniqueOrThrow({ where: { email } })
  const membership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: owner.id } })
  return { agent, owner, workspaceId: membership.workspaceId }
}

describe('contacts', () => {
  it('creates a contact with a company and the detail includes the company name', async () => {
    const { agent } = await setup('c1@example.com')
    const company = await agent.post('/api/v1/companies').send({ name: 'Acme' })
    const created = await agent.post(base).send({ fullName: 'Jane Doe', companyId: company.body.data.id })
    expect(created.status).toBe(201)

    const detail = await agent.get(`${base}/${created.body.data.id}`)
    expect(detail.body.data.company).toMatchObject({ name: 'Acme' })
  })

  it('returns 422 for an invalid email', async () => {
    const { agent } = await setup('c2@example.com')
    const res = await agent.post(base).send({ fullName: 'Bad Email', email: 'not-an-email' })
    expect(res.status).toBe(422)
  })

  it('returns 422 and creates nothing when the company belongs to another workspace', async () => {
    const { agent } = await setup('c3a@example.com')
    const other = await setup('c3b@example.com')
    const foreign = await other.agent.post('/api/v1/companies').send({ name: 'Foreign Co' })

    const before = await prisma.contact.count()
    const res = await agent.post(base).send({ fullName: 'Sneaky', companyId: foreign.body.data.id })
    expect(res.status).toBe(422)
    expect(await prisma.contact.count()).toBe(before)
  })

  it('filters by status and searches by name within the workspace', async () => {
    const { agent } = await setup('c4@example.com')
    await agent.post(base).send({ fullName: 'Alpha Lead', status: 'lead' })
    await agent.post(base).send({ fullName: 'Beta Customer', status: 'customer' })

    const byStatus = await agent.get(`${base}?status=customer`)
    expect(byStatus.body.data.map((c: { fullName: string }) => c.fullName)).toEqual(['Beta Customer'])

    const bySearch = await agent.get(`${base}?search=alpha`)
    expect(bySearch.body.data).toHaveLength(1)
  })

  it('deleting a contact keeps its deals and tasks with contactId set to null', async () => {
    const { agent, owner, workspaceId } = await setup('c5@example.com')
    const contact = await agent.post(base).send({ fullName: 'Going Away' })
    const contactId = contact.body.data.id as string

    const stage = await prisma.pipelineStage.findFirstOrThrow({ where: { workspaceId } })
    const deal = await prisma.deal.create({
      data: {
        workspace: { connect: { id: workspaceId } },
        owner: { connect: { id: owner.id } },
        pipelineStage: { connect: { id: stage.id } },
        contact: { connect: { id: contactId } },
        name: 'Kept deal',
      },
    })
    const task = await prisma.task.create({
      data: {
        workspace: { connect: { id: workspaceId } },
        owner: { connect: { id: owner.id } },
        contact: { connect: { id: contactId } },
        title: 'Kept task',
      },
    })

    const res = await agent.delete(`${base}/${contactId}`)
    expect(res.status).toBe(204)

    expect((await prisma.deal.findUniqueOrThrow({ where: { id: deal.id } })).contactId).toBeNull()
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).contactId).toBeNull()
  })

  it('returns the deals and tasks related to a contact', async () => {
    const { agent, workspaceId } = await setup('c6@example.com')
    const contact = await agent.post(base).send({ fullName: 'Related Owner' })
    const contactId = contact.body.data.id as string
    const stage = await prisma.pipelineStage.findFirstOrThrow({ where: { workspaceId } })

    await agent.post('/api/v1/deals').send({ name: 'Deal A', pipelineStageId: stage.id, contactId })
    await agent.post('/api/v1/deals').send({ name: 'Deal B', pipelineStageId: stage.id, contactId })
    await agent.post('/api/v1/tasks').send({ title: 'Task A', contactId })
    await agent.post('/api/v1/tasks').send({ title: 'Task B', contactId })
    await agent.post('/api/v1/tasks').send({ title: 'Task C', contactId })

    const deals = await agent.get(`${base}/${contactId}/deals`)
    expect(deals.status).toBe(200)
    expect(deals.body.meta.total).toBe(2)
    expect(deals.body.data.map((d: { name: string }) => d.name).sort()).toEqual(['Deal A', 'Deal B'])

    const tasks = await agent.get(`${base}/${contactId}/tasks`)
    expect(tasks.status).toBe(200)
    expect(tasks.body.meta.total).toBe(3)
    expect(tasks.body.data.map((t: { title: string }) => t.title).sort()).toEqual(['Task A', 'Task B', 'Task C'])
  })

  it('returns empty related lists for a contact with no deals or tasks', async () => {
    const { agent } = await setup('c7@example.com')
    const contact = await agent.post(base).send({ fullName: 'Empty Contact' })
    const contactId = contact.body.data.id as string

    const deals = await agent.get(`${base}/${contactId}/deals`)
    expect(deals.body.data).toEqual([])
    expect(deals.body.meta.total).toBe(0)

    const tasks = await agent.get(`${base}/${contactId}/tasks`)
    expect(tasks.body.data).toEqual([])
    expect(tasks.body.meta.total).toBe(0)
  })

  it('never returns another workspace records through the related endpoints', async () => {
    const { agent } = await setup('c8a@example.com')
    const other = await setup('c8b@example.com')
    const mine = await agent.post(base).send({ fullName: 'Mine' })
    const theirs = await other.agent.post(base).send({ fullName: 'Theirs' })
    const stage = await prisma.pipelineStage.findFirstOrThrow({ where: { workspaceId: other.workspaceId } })

    await other.agent.post('/api/v1/deals').send({ name: 'Their deal', pipelineStageId: stage.id, contactId: theirs.body.data.id })
    await other.agent.post('/api/v1/tasks').send({ title: 'Their task', contactId: theirs.body.data.id })

    const deals = await agent.get(`${base}/${mine.body.data.id}/deals`)
    expect(deals.body.data).toEqual([])
    expect(deals.body.meta.total).toBe(0)

    const tasks = await agent.get(`${base}/${mine.body.data.id}/tasks`)
    expect(tasks.body.data).toEqual([])
    expect(tasks.body.meta.total).toBe(0)
  })

  it('returns 404 for a related query against another workspace contact', async () => {
    const { agent } = await setup('c9a@example.com')
    const other = await setup('c9b@example.com')
    const theirs = await other.agent.post(base).send({ fullName: 'Theirs' })

    expect((await agent.get(`${base}/${theirs.body.data.id}/deals`)).status).toBe(404)
    expect((await agent.get(`${base}/${theirs.body.data.id}/tasks`)).status).toBe(404)
  })
})
