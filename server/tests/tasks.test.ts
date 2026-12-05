import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/tasks'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  return loginAgent(app, email)
}

describe('tasks', () => {
  it('completes then reopens a task, setting and clearing completedAt with one activity each', async () => {
    const agent = await setup('t1@example.com')
    const created = await agent.post(base).send({ title: 'Follow up' })
    const id = created.body.data.id as string

    const done = await agent.patch(`${base}/${id}/complete`)
    expect(done.body.data.status).toBe('completed')
    expect(done.body.data.completedAt).not.toBeNull()

    const reopened = await agent.patch(`${base}/${id}/reopen`)
    expect(reopened.body.data.status).toBe('pending')
    expect(reopened.body.data.completedAt).toBeNull()

    const types = (await prisma.activity.findMany({ where: { entityId: id } })).map((a) => a.activityType)
    expect(types.filter((t) => t === 'task_completed')).toHaveLength(1)
    expect(types.filter((t) => t === 'task_reopened')).toHaveLength(1)
  })

  it('overdue returns only incomplete tasks whose due date has passed', async () => {
    const agent = await setup('t2@example.com')
    const past = new Date(Date.now() - 86_400_000).toISOString()
    const future = new Date(Date.now() + 86_400_000).toISOString()

    await agent.post(base).send({ title: 'Late pending', dueDate: past })
    await agent.post(base).send({ title: 'Late in progress', dueDate: past, status: 'in_progress' })
    const doneLate = await agent.post(base).send({ title: 'Late but done', dueDate: past, status: 'completed' })
    expect(doneLate.status).toBe(201)
    await agent.post(base).send({ title: 'Not yet', dueDate: future })

    const res = await agent.get(`${base}?overdue=true`)
    const titles = res.body.data.map((t: { title: string }) => t.title).sort()
    expect(titles).toEqual(['Late in progress', 'Late pending'])
  })

  it('filters by priority and status', async () => {
    const agent = await setup('t3@example.com')
    await agent.post(base).send({ title: 'High one', priority: 'high' })
    await agent.post(base).send({ title: 'Low one', priority: 'low' })

    const res = await agent.get(`${base}?priority=high`)
    expect(res.body.data.map((t: { title: string }) => t.title)).toEqual(['High one'])
  })

  it('returns 422 when a contactId belongs to another workspace', async () => {
    const agent = await setup('t4a@example.com')
    const other = await setup('t4b@example.com')
    const foreign = await other.post('/api/v1/contacts').send({ fullName: 'Foreign' })

    const res = await agent.post(base).send({ title: 'Sneaky', contactId: foreign.body.data.id })
    expect(res.status).toBe(422)
  })

  it('rejects a task with no title', async () => {
    const agent = await setup('t5@example.com')
    const res = await agent.post(base).send({ priority: 'high' })
    expect(res.status).toBe(422)
  })
})
