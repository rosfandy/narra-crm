import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/deals'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  const agent = await loginAgent(app, email)
  const stages = (await agent.get('/api/v1/pipeline/stages')).body.data as Array<{ id: string; name: string }>
  return { agent, stages }
}

async function createDeal(agent: Awaited<ReturnType<typeof loginAgent>>, stageId: string, extra = {}) {
  return agent.post(base).send({ name: 'Big deal', pipelineStageId: stageId, value: 1000, ...extra })
}

describe('deals', () => {
  it('creates a deal with a stage and lists it with the stage name and position', async () => {
    const { agent, stages } = await setup('deal1@example.com')
    const created = await createDeal(agent, stages[0].id)
    expect(created.status).toBe(201)

    const list = await agent.get(base)
    expect(list.body.data[0].pipelineStage).toMatchObject({ name: 'New', position: 1 })
  })

  it('filters the list by stage', async () => {
    const { agent, stages } = await setup('filter@example.com')
    await createDeal(agent, stages[0].id, { name: 'A' })
    await createDeal(agent, stages[1].id, { name: 'B' })

    const res = await agent.get(`${base}?pipelineStageId=${stages[1].id}`)
    expect(res.body.data.map((d: { name: string }) => d.name)).toEqual(['B'])
  })

  it('changes stage, persists it, and writes one deal_stage_changed activity', async () => {
    const { agent, stages } = await setup('move@example.com')
    const deal = await createDeal(agent, stages[0].id)
    const id = deal.body.data.id as string

    const res = await agent.patch(`${base}/${id}/stage`).send({ pipelineStageId: stages[1].id })
    expect(res.status).toBe(200)

    const fetched = await agent.get(`${base}/${id}`)
    expect(fetched.body.data.pipelineStage.name).toBe('Qualified')

    const changes = await prisma.activity.findMany({ where: { entityId: id, activityType: 'deal_stage_changed' } })
    expect(changes).toHaveLength(1)
  })

  it('blocks moving a deal out of a terminal Won stage with 409', async () => {
    const { agent, stages } = await setup('won@example.com')
    const won = stages.find((s) => s.name === 'Won')!
    const deal = await createDeal(agent, won.id)
    const id = deal.body.data.id as string

    const res = await agent.patch(`${base}/${id}/stage`).send({ pipelineStageId: stages[0].id })
    expect(res.status).toBe(409)
  })

  it('returns 422 for a negative value', async () => {
    const { agent, stages } = await setup('neg@example.com')
    const res = await createDeal(agent, stages[0].id, { value: -5 })
    expect(res.status).toBe(422)
  })

  it('returns 422 and creates nothing when contactId belongs to another workspace', async () => {
    const { agent, stages } = await setup('ref-a@example.com')
    await registerUser(app, 'ref-b@example.com')
    const otherUser = await prisma.user.findUniqueOrThrow({ where: { email: 'ref-b@example.com' } })
    const otherMembership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: otherUser.id } })
    const foreign = await prisma.contact.create({
      data: {
        workspace: { connect: { id: otherMembership.workspaceId } },
        owner: { connect: { id: otherUser.id } },
        fullName: 'Foreign',
      },
    })

    const before = await prisma.deal.count()
    const res = await createDeal(agent, stages[0].id, { contactId: foreign.id })
    expect(res.status).toBe(422)
    expect(await prisma.deal.count()).toBe(before)
  })

  it('returns the associated contact and company on GET /:id', async () => {
    const { agent, stages } = await setup('detail@example.com')
    const company = await agent.post('/api/v1/companies').send({ name: 'Acme' })
    const deal = await createDeal(agent, stages[0].id, { companyId: company.body.data.id })

    const res = await agent.get(`${base}/${deal.body.data.id}`)
    expect(res.body.data.company).toMatchObject({ name: 'Acme' })
    expect(res.body.data.contact).toBeNull()
  })
})
