import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/dashboard'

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
  const stageId = (name: string) => stages.find((s) => s.name === name)!.id
  return { agent, stageId }
}

describe('dashboard', () => {
  it('returns zeros, not errors, for a workspace with no records', async () => {
    const { agent } = await setup('empty@example.com')
    const res = await agent.get(`${base}/overview`)
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({
      contacts: 0,
      companies: 0,
      openDeals: { count: 0, value: 0 },
      wonValue: 0,
      overdueTasks: 0,
    })
  })

  it('overview counts match the records created', async () => {
    const { agent, stageId } = await setup('overview@example.com')
    await agent.post('/api/v1/companies').send({ name: 'Acme' })
    await agent.post('/api/v1/contacts').send({ fullName: 'Jane' })
    await agent.post('/api/v1/contacts').send({ fullName: 'John' })
    await agent.post('/api/v1/deals').send({ name: 'Open', pipelineStageId: stageId('New'), value: 500 })
    await agent.post('/api/v1/deals').send({ name: 'Also open', pipelineStageId: stageId('Qualified'), value: 250 })
    await agent.post('/api/v1/deals').send({ name: 'Won', pipelineStageId: stageId('Won'), value: 1000 })
    await agent.post('/api/v1/tasks').send({ title: 'Overdue', dueDate: new Date(Date.now() - 86_400_000).toISOString() })

    const res = await agent.get(`${base}/overview`)
    expect(res.body.data).toEqual({
      contacts: 2,
      companies: 1,
      openDeals: { count: 2, value: 750 },
      wonValue: 1000,
      overdueTasks: 1,
    })
  })

  it('pipeline summary sums values per stage and shows only won deals under Won', async () => {
    const { agent, stageId } = await setup('pipeline@example.com')
    await agent.post('/api/v1/deals').send({ name: 'A', pipelineStageId: stageId('New'), value: 100 })
    await agent.post('/api/v1/deals').send({ name: 'B', pipelineStageId: stageId('New'), value: 200 })
    await agent.post('/api/v1/deals').send({ name: 'C', pipelineStageId: stageId('Won'), value: 900 })

    const res = await agent.get(`${base}/pipeline`)
    expect(res.status).toBe(200)
    const byName = Object.fromEntries(
      res.body.data.map((s: { name: string; count: number; value: number }) => [s.name, s]),
    ) as Record<string, { count: number; value: number }>

    expect(byName['New']).toMatchObject({ count: 2, value: 300 })
    expect(byName['Won']).toMatchObject({ count: 1, value: 900 })
    expect(byName['Qualified']).toMatchObject({ count: 0, value: 0 })
    expect(res.body.data).toHaveLength(6)
  })

  it('ignores another workspace records in every count', async () => {
    const mine = await setup('isolate-me@example.com')
    const theirs = await setup('isolate-them@example.com')
    await theirs.agent.post('/api/v1/companies').send({ name: 'Foreign' })
    await theirs.agent.post('/api/v1/deals').send({
      name: 'Foreign deal',
      pipelineStageId: theirs.stageId('Won'),
      value: 5000,
    })

    const overview = await mine.agent.get(`${base}/overview`)
    expect(overview.body.data.companies).toBe(0)
    expect(overview.body.data.wonValue).toBe(0)

    const pipeline = await mine.agent.get(`${base}/pipeline`)
    expect(pipeline.body.data.every((s: { count: number }) => s.count === 0)).toBe(true)
  })

  it('insights returns available with an empty list when none are generated', async () => {
    const { agent } = await setup('insights@example.com')
    const res = await agent.get(`${base}/insights`)
    expect(res.body.data).toEqual({ status: 'available', items: [] })
  })

  it('upcoming tasks are open tasks ordered by due date', async () => {
    const { agent } = await setup('upcoming@example.com')
    await agent.post('/api/v1/tasks').send({ title: 'Later', dueDate: '2030-06-01T00:00:00.000Z' })
    await agent.post('/api/v1/tasks').send({ title: 'Sooner', dueDate: '2030-01-01T00:00:00.000Z' })
    await agent.post('/api/v1/tasks').send({ title: 'Done', dueDate: '2029-01-01T00:00:00.000Z', status: 'completed' })

    const res = await agent.get(`${base}/tasks`)
    expect(res.body.data.map((t: { title: string }) => t.title)).toEqual(['Sooner', 'Later'])
  })
})
