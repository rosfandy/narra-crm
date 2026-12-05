import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { HindsightClient, HindsightError } from '../src/services/hindsight/hindsight.client.js'
import { loginAgent, registerUser, resetDatabase, TEST_ENV } from './helpers/fixtures.js'

// A stub standing in for the Hindsight HTTP client. Tests inspect calls, never the network.
function mockClient() {
  return {
    health: vi.fn().mockResolvedValue(undefined),
    retain: vi.fn().mockResolvedValue({ success: true }),
    recall: vi.fn().mockResolvedValue({ results: [] }),
    reflect: vi.fn().mockResolvedValue({ text: '' }),
  }
}

// The app is rebuilt per test so each test's mock is the one the app actually calls.
let client = mockClient()
let app = buildApp(client)
const base = '/api/v1/memory'

function buildApp(c: ReturnType<typeof mockClient> | null) {
  return createApp(
    { ...TEST_ENV, AI_PROVIDER: 'fake' },
    { authRateLimit: { windowMs: 60_000, limit: 10_000 }, hindsightClient: c as unknown as HindsightClient | null },
  )
}

beforeEach(async () => {
  await resetDatabase()
  client = mockClient()
  app = buildApp(client)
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
  const note = await agent.post(`/api/v1/contacts/${contact.body.data.id}/notes`).send({ content: 'Budget is 50 million.' })
  return {
    agent,
    workspaceId: membership.workspaceId,
    contactId: contact.body.data.id as string,
    noteId: note.body.data.id as string,
  }
}

describe('memory retain (PRD 6.3, criteria 14-16)', () => {
  it('retains a note into the customer-scoped bank with the note as source', async () => {
    const { agent, workspaceId, contactId, noteId } = await setup('mem1@example.com')

    const res = await agent.post(`${base}/contacts/${contactId}/retain`).send({ noteId })
    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ status: 'retained', sourceNoteId: noteId })

    const [bankId, body] = client.retain.mock.calls[0]
    expect(bankId).toBe(`workspace:${workspaceId}:contact:${contactId}`)
    expect(body.items[0]).toMatchObject({ content: 'Budget is 50 million.', document_id: noteId })
    expect(body.async).toBe(false)
  })

  it('does not call Hindsight twice for the same note (duplicate prevention)', async () => {
    const { agent, contactId, noteId } = await setup('mem2@example.com')

    await agent.post(`${base}/contacts/${contactId}/retain`).send({ noteId })
    await agent.post(`${base}/contacts/${contactId}/retain`).send({ noteId })

    expect(client.retain).toHaveBeenCalledTimes(1)
    expect(await prisma.customerMemoryRef.count({ where: { contactId, sourceNoteId: noteId } })).toBe(1)
  })

  it('marks the ref failed and returns 503 when Hindsight is down, without losing the note', async () => {
    const { agent, contactId, noteId } = await setup('mem3@example.com')
    client.retain.mockRejectedValueOnce(new HindsightError('HINDSIGHT_UNAVAILABLE', 'Hindsight is unreachable', true))

    const res = await agent.post(`${base}/contacts/${contactId}/retain`).send({ noteId })
    expect(res.status).toBe(503)
    expect(res.body.error.code).toBe('HINDSIGHT_UNAVAILABLE')

    const ref = await prisma.customerMemoryRef.findUniqueOrThrow({ where: { contactId_sourceNoteId: { contactId, sourceNoteId: noteId } } })
    expect(ref.status).toBe('failed')
    expect((await agent.get(`/api/v1/contacts/${contactId}/notes`)).body.data[0].id).toBe(noteId)

    // A retry after recovery completes the retain.
    const retry = await agent.post(`${base}/contacts/${contactId}/retain`).send({ noteId })
    expect(retry.status).toBe(201)
    expect(retry.body.data.status).toBe('retained')
  })

  it('returns 404 for a note that belongs to a different contact', async () => {
    const { agent, contactId, noteId } = await setup('mem4@example.com')
    const other = await agent.post('/api/v1/contacts').send({ fullName: 'Other Person' })

    const res = await agent.post(`${base}/contacts/${other.body.data.id}/retain`).send({ noteId })
    expect(res.status).toBe(404)
    expect(client.retain).not.toHaveBeenCalled()
    expect(contactId).toBeTruthy()
  })
})

describe('memory recall and reflect (criteria 17-18)', () => {
  it('recalls from the contact scope and reports found when memories exist', async () => {
    const { agent, workspaceId, contactId } = await setup('mem5@example.com')
    client.recall.mockResolvedValueOnce({
      results: [{ id: 'm1', text: 'Budget is 50 million.', type: 'experience', context: null, document_id: 'n1' }],
    })

    const res = await agent.post(`${base}/contacts/${contactId}/recall`).send({ query: 'What budget did she mention?' })
    expect(res.status).toBe(200)
    expect(res.body.data.found).toBe(true)
    expect(res.body.data.results[0]).toMatchObject({ text: 'Budget is 50 million.', documentId: 'n1' })
    expect(client.recall.mock.calls[0][0]).toBe(`workspace:${workspaceId}:contact:${contactId}`)
  })

  it('reports found=false instead of inventing an answer when nothing is recalled', async () => {
    const { agent, contactId } = await setup('mem6@example.com')
    const res = await agent.post(`${base}/contacts/${contactId}/recall`).send({ query: 'Anything?' })
    expect(res.body.data).toEqual({ found: false, results: [] })
  })

  it('returns reflect text from the contact scope', async () => {
    const { agent, contactId } = await setup('mem7@example.com')
    client.reflect.mockResolvedValueOnce({ text: 'Budget has been stable.' })

    const res = await agent.post(`${base}/contacts/${contactId}/reflect`).send({ query: 'How has the budget changed?' })
    expect(res.body.data.text).toBe('Budget has been stable.')
  })
})

describe('memory availability and isolation (criteria 23, 27)', () => {
  it('reports not_configured and keeps CRM routes working when no Hindsight URL is set', async () => {
    const bare = createApp({ ...TEST_ENV, AI_PROVIDER: 'fake' }, { authRateLimit: { windowMs: 60_000, limit: 10_000 }, hindsightClient: null })
    await registerUser(bare, 'mem8@example.com')
    const agent = await loginAgent(bare, 'mem8@example.com')
    const contact = await agent.post('/api/v1/contacts').send({ fullName: 'No Memory' })

    const status = await agent.get(`${base}/status`)
    expect(status.body.data).toEqual({ configured: false, status: 'not_configured' })

    const recall = await agent.post(`${base}/contacts/${contact.body.data.id}/recall`).send({ query: 'hi' })
    expect(recall.status).toBe(503)
    expect(recall.body.error.code).toBe('HINDSIGHT_NOT_CONFIGURED')

    expect((await agent.get(`/api/v1/contacts/${contact.body.data.id}`)).status).toBe(200)
  })

  it('reports unavailable without failing the status request when Hindsight is down', async () => {
    const { agent } = await setup('mem9@example.com')
    client.health.mockRejectedValueOnce(new HindsightError('HINDSIGHT_TIMEOUT', 'Hindsight request timed out', true))

    const res = await agent.get(`${base}/status`)
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({ configured: true, status: 'unavailable', code: 'HINDSIGHT_TIMEOUT' })
  })

  it('does not let a workspace recall another workspace contact', async () => {
    const owner = await setup('mem10a@example.com')
    const intruder = await setup('mem10b@example.com')

    const res = await intruder.agent.post(`${base}/contacts/${owner.contactId}/recall`).send({ query: 'budget' })
    expect(res.status).toBe(404)
    expect(client.recall).not.toHaveBeenCalled()
  })
})
