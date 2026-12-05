import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { FakeProvider } from '../src/services/ai/providers/fake.provider.js'
import { loginAgent, registerUser, resetDatabase, TEST_ENV } from './helpers/fixtures.js'

const fake = new FakeProvider()
const app = createApp({ ...TEST_ENV, AI_PROVIDER: 'fake' }, { authRateLimit: { windowMs: 60_000, limit: 10_000 }, fakeProvider: fake })

const validAnalysis = {
  summary: 'Customer is evaluating CRM solutions.',
  needs: ['Better customer tracking'],
  painPoints: ['Manual customer management'],
  buyingSignals: ['Interested in automation'],
  concerns: ['Implementation cost'],
  recommendedNextAction: 'Schedule a product demonstration',
}

beforeEach(async () => {
  await resetDatabase()
  fake.failWith = null
  fake.structuredReply = validAnalysis
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  const agent = await loginAgent(app, email)
  const user = await prisma.user.findUniqueOrThrow({ where: { email } })
  const membership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: user.id } })
  const contact = await agent.post('/api/v1/contacts').send({ fullName: 'Sarah Johnson' })
  await agent.post(`/api/v1/contacts/${contact.body.data.id}/notes`).send({ content: 'Wants automated follow-ups.' })
  return { agent, workspaceId: membership.workspaceId, contactId: contact.body.data.id as string }
}

describe('AI insights (PRD 6.4, criteria 19-20)', () => {
  it('derives grounded insights from a completed analysis', async () => {
    const { agent, contactId } = await setup('ins1@example.com')
    await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)

    const res = await agent.get('/api/v1/insights')
    expect(res.status).toBe(200)

    const categories = res.body.data.map((i: { category: string }) => i.category).sort()
    expect(categories).toEqual([
      'buying_signals',
      'customer_concerns',
      'follow_up_recommendations',
      'sales_opportunities',
    ])

    const followUp = res.body.data.find((i: { category: string }) => i.category === 'follow_up_recommendations')
    expect(followUp.suggestedAction).toBe('Schedule a product demonstration')
    expect(followUp.sourceReferences).toMatchObject({ contactId })
    expect(followUp.contact.fullName).toBe('Sarah Johnson')
  })

  it('does not duplicate insights when the same contact is analyzed again', async () => {
    const { agent, contactId } = await setup('ins2@example.com')
    await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)
    await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)

    const res = await agent.get('/api/v1/insights')
    expect(res.body.data).toHaveLength(4)
  })

  it('filters insights by category', async () => {
    const { agent, contactId } = await setup('ins3@example.com')
    await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)

    const res = await agent.get('/api/v1/insights?category=buying_signals')
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0].title).toBe('Buying signals')
  })

  it('returns 422 for an unknown category', async () => {
    const { agent } = await setup('ins4@example.com')
    const res = await agent.get('/api/v1/insights?category=nonsense')
    expect(res.status).toBe(422)
  })

  it('gets and deletes a single insight', async () => {
    const { agent, contactId } = await setup('ins5@example.com')
    await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)
    const list = await agent.get('/api/v1/insights')
    const id = list.body.data[0].id as string

    const detail = await agent.get(`/api/v1/insights/${id}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.id).toBe(id)

    expect((await agent.delete(`/api/v1/insights/${id}`)).status).toBe(204)
    expect((await agent.get(`/api/v1/insights/${id}`)).status).toBe(404)
  })

  it('generates insights on demand via /insights/generate', async () => {
    const { agent, contactId } = await setup('ins6@example.com')
    const res = await agent.post('/api/v1/insights/generate').send({ contactId })
    expect(res.status).toBe(200)
    expect(res.body.data.length).toBeGreaterThan(0)
  })

  it('does not expose another workspace insights', async () => {
    const owner = await setup('ins7a@example.com')
    await owner.agent.post(`/api/v1/ai/contacts/${owner.contactId}/analyze`)
    const list = await owner.agent.get('/api/v1/insights')
    const id = list.body.data[0].id as string

    const intruder = await setup('ins7b@example.com')
    expect((await intruder.agent.get(`/api/v1/insights/${id}`)).status).toBe(404)
    expect((await intruder.agent.delete(`/api/v1/insights/${id}`)).status).toBe(404)
    expect((await intruder.agent.get('/api/v1/insights')).body.data).toEqual([])
  })
})
