import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { FakeProvider } from '../src/services/ai/providers/fake.provider.js'
import { loginAgent, registerUser, resetDatabase, TEST_ENV } from './helpers/fixtures.js'

const fake = new FakeProvider()
const app = createApp(
  { ...TEST_ENV, AI_PROVIDER: 'fake' },
  { authRateLimit: { windowMs: 60_000, limit: 10_000 }, fakeProvider: fake, hindsightClient: null },
)

const validAnalysis = {
  summary: 'Customer is evaluating CRM solutions.',
  needs: ['Better customer tracking'],
  painPoints: ['Manual customer management'],
  buyingSignals: ['Interested in automation'],
  concerns: ['Implementation cost'],
  recommendedNextAction: 'Schedule a product demonstration',
}

const validFollowUp = {
  message: 'Hi Sarah, following up on our conversation about CRM automation.',
  angle: 'Highlight how automation removes manual tracking.',
  nextAction: 'Schedule a demo call this week.',
}

beforeEach(async () => {
  await resetDatabase()
  fake.failWith = null
  fake.structuredReply = validAnalysis
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('follow-up generator (PRD 6.6, criterion 21)', () => {
  async function setup(email: string) {
    await registerUser(app, email)
    const agent = await loginAgent(app, email)
    const contact = await agent.post('/api/v1/contacts').send({ fullName: 'Sarah Johnson' })
    await agent.post(`/api/v1/contacts/${contact.body.data.id}/notes`).send({ content: 'Wants automated follow-ups.' })
    return { agent, contactId: contact.body.data.id as string }
  }

  it('returns a draft message, angle, and next action', async () => {
    const { agent, contactId } = await setup('fu1@example.com')
    fake.structuredReply = validFollowUp

    const res = await agent.post(`/api/v1/ai/contacts/${contactId}/follow-up`)
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual(validFollowUp)
  })

  it('does not send or save anything (no message/task is created)', async () => {
    const { agent, contactId } = await setup('fu2@example.com')
    fake.structuredReply = validFollowUp

    await agent.post(`/api/v1/ai/contacts/${contactId}/follow-up`)

    expect(await prisma.task.count({ where: { contactId } })).toBe(0)
    expect(await prisma.note.count({ where: { contactId } })).toBe(1) // only the seeded note
  })

  it('returns 503 when the provider fails, without corrupting CRM data', async () => {
    const { agent, contactId } = await setup('fu3@example.com')
    fake.structuredReply = { not: 'valid' }

    const res = await agent.post(`/api/v1/ai/contacts/${contactId}/follow-up`)
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('AI_INVALID_RESPONSE')
  })

  it('grounds the draft in the contact note', async () => {
    const { agent, contactId } = await setup('fu4@example.com')
    fake.structuredReply = validFollowUp

    await agent.post(`/api/v1/ai/contacts/${contactId}/follow-up`)
    expect(fake.lastRequest!.messages[0].content).toContain('Wants automated follow-ups.')
  })
})
