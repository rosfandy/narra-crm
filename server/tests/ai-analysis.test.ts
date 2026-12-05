import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { FakeProvider } from '../src/services/ai/providers/fake.provider.js'
import { AIProviderError } from '../src/services/ai/providers/provider.interface.js'
import { loginAgent, registerUser, resetDatabase, TEST_ENV } from './helpers/fixtures.js'

// AI_PROVIDER=fake routes every AI call to the injected FakeProvider, so no network is used.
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
  const note = await agent.post(`/api/v1/contacts/${contact.body.data.id}/notes`).send({ content: 'Wants automated follow-ups.' })
  return { agent, workspaceId: membership.workspaceId, contactId: contact.body.data.id as string, note: note.body.data }
}

describe('customer analysis (PRD 6.2, criteria 11-13)', () => {
  it('returns validated structured output and stores it in PostgreSQL with provider metadata', async () => {
    const { agent, contactId } = await setup('ai1@example.com')
    const res = await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)

    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ status: 'completed', result: validAnalysis, provider: 'fake', modelName: 'fake-model' })

    const stored = await prisma.aiAnalysis.findUniqueOrThrow({ where: { id: res.body.data.id } })
    expect(stored.result).toEqual(validAnalysis)
    expect(stored.status).toBe('completed')
  })

  it('records a traceable operation linked to the analysis', async () => {
    const { agent, contactId } = await setup('ai2@example.com')
    const res = await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)

    const analysis = await prisma.aiAnalysis.findUniqueOrThrow({ where: { id: res.body.data.id } })
    expect(analysis.operationId).not.toBeNull()

    const detail = await agent.get(`/api/v1/ai/operations/${analysis.operationId}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data).toMatchObject({ operationType: 'customer_analysis', status: 'completed', provider: 'fake' })
  })

  it('rejects output that does not match the schema and stores the analysis as failed', async () => {
    const { agent, contactId } = await setup('ai3@example.com')
    fake.structuredReply = { summary: 'Missing required lists' }

    const res = await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('AI_INVALID_RESPONSE')

    const [row] = await prisma.aiAnalysis.findMany({ where: { contactId } })
    expect(row.status).toBe('failed')
    expect(row.result).toBeNull()
    expect(row.errorMessage).toBeTruthy()
  })

  it('preserves CRM data when the provider fails, and allows a retry that succeeds', async () => {
    const { agent, contactId, note } = await setup('ai4@example.com')
    fake.failWith = new AIProviderError('AI_RATE_LIMITED', 'AI provider rate limit exceeded', true)

    const failed = await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)
    expect(failed.status).toBe(503)
    expect(failed.body.error.code).toBe('AI_RATE_LIMITED')

    // The contact and note are untouched by the failure.
    expect((await agent.get(`/api/v1/contacts/${contactId}`)).status).toBe(200)
    expect((await agent.get(`/api/v1/contacts/${contactId}/notes`)).body.data[0].id).toBe(note.id)

    fake.failWith = null
    const retry = await agent.post(`/api/v1/ai/contacts/${contactId}/analyze`)
    expect(retry.status).toBe(201)

    const history = await agent.get(`/api/v1/ai/contacts/${contactId}/analyses`)
    expect(history.body.data.map((a: { status: string }) => a.status).sort()).toEqual(['completed', 'failed'])
  })

  it('returns 404 when analysing a contact from another workspace', async () => {
    const owner = await setup('ai5a@example.com')
    const intruder = await setup('ai5b@example.com')

    const res = await intruder.agent.post(`/api/v1/ai/contacts/${owner.contactId}/analyze`)
    expect(res.status).toBe(404)
    expect(await prisma.aiAnalysis.count({ where: { contactId: owner.contactId } })).toBe(0)
  })

  it('returns 404 for another workspace analysis detail', async () => {
    const owner = await setup('ai6a@example.com')
    const created = await owner.agent.post(`/api/v1/ai/contacts/${owner.contactId}/analyze`)
    const intruder = await setup('ai6b@example.com')

    const res = await intruder.agent.get(`/api/v1/ai/analyses/${created.body.data.id}`)
    expect(res.status).toBe(404)
  })
})

describe('CRM stays usable when AI is unavailable (criterion 23, PRD 16.3)', () => {
  it('returns 503 with a clear code when no provider is configured', async () => {
    // A bare app with no fake injected and no AI env: createProvider must report not configured.
    const bare = createApp({ ...TEST_ENV, AI_PROVIDER: 'openai-compatible' } as never, {
      authRateLimit: { windowMs: 60_000, limit: 10_000 },
    })
    await registerUser(bare, 'ai7@example.com')
    const agent = await loginAgent(bare, 'ai7@example.com')
    const contact = await agent.post('/api/v1/contacts').send({ fullName: 'No AI' })

    const res = await agent.post(`/api/v1/ai/contacts/${contact.body.data.id}/analyze`)
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('AI_NOT_CONFIGURED')

    // Core CRM keeps working.
    expect((await agent.get(`/api/v1/contacts/${contact.body.data.id}`)).status).toBe(200)
  })
})
