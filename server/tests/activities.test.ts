import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('activities', () => {
  it('lists activities newest first and paginates', async () => {
    await registerUser(app, 'act1@example.com')
    const agent = await loginAgent(app, 'act1@example.com')
    await agent.post('/api/v1/companies').send({ name: 'First' })
    await agent.post('/api/v1/companies').send({ name: 'Second' })
    await agent.post('/api/v1/companies').send({ name: 'Third' })

    const page1 = await agent.get('/api/v1/activities?limit=2&page=1')
    expect(page1.body.data).toHaveLength(2)
    expect(page1.body.meta).toMatchObject({ total: 3, totalPages: 2 })
    expect(new Date(page1.body.data[0].createdAt).getTime()).toBeGreaterThanOrEqual(
      new Date(page1.body.data[1].createdAt).getTime(),
    )
    expect(page1.body.data[0].description).toContain('Third')

    const page2 = await agent.get('/api/v1/activities?limit=2&page=2')
    expect(page2.body.data).toHaveLength(1)
  })

  it('filters by entity type', async () => {
    await registerUser(app, 'act2@example.com')
    const agent = await loginAgent(app, 'act2@example.com')
    await agent.post('/api/v1/companies').send({ name: 'Co' })
    await agent.post('/api/v1/tasks').send({ title: 'Task' })

    const res = await agent.get('/api/v1/activities?entityType=task')
    expect(res.body.data.map((a: { entityType: string }) => a.entityType)).toEqual(['task'])
  })

  it('does not include another workspace activity', async () => {
    await registerUser(app, 'act3a@example.com')
    await registerUser(app, 'act3b@example.com')
    const a = await loginAgent(app, 'act3a@example.com')
    const b = await loginAgent(app, 'act3b@example.com')
    await b.post('/api/v1/companies').send({ name: 'Theirs' })

    const res = await a.get('/api/v1/activities')
    expect(res.body.data.every((x: { description: string }) => !x.description.includes('Theirs'))).toBe(true)
  })

  it('returns a validation error for an unknown entityType', async () => {
    await registerUser(app, 'act4@example.com')
    const agent = await loginAgent(app, 'act4@example.com')
    const res = await agent.get('/api/v1/activities?entityType=bogus')
    expect(res.status).toBe(422)
  })
})
