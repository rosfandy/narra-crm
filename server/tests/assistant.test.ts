import bcrypt from 'bcryptjs'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'
import { prisma } from '../src/config/database.js'
import { FakeProvider } from '../src/services/ai/providers/fake.provider.js'
import { AIProviderError } from '../src/services/ai/providers/provider.interface.js'
import { loginAgent, PASSWORD, registerUser, resetDatabase, TEST_ENV } from './helpers/fixtures.js'

const fake = new FakeProvider()
const app = createApp({ ...TEST_ENV, AI_PROVIDER: 'fake' }, { authRateLimit: { windowMs: 60_000, limit: 10_000 }, fakeProvider: fake })
const base = '/api/v1/assistant/conversations'

beforeEach(async () => {
  await resetDatabase()
  fake.failWith = null
  fake.lastRequest = null
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  const agent = await loginAgent(app, email)
  const user = await prisma.user.findUniqueOrThrow({ where: { email } })
  const membership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: user.id } })
  return { agent, userId: user.id, workspaceId: membership.workspaceId }
}

async function newConversation(agent: Awaited<ReturnType<typeof setup>>['agent']) {
  const res = await agent.post(base)
  return res.body.data.id as string
}

describe('assistant conversations (PRD 6.5, 8.12)', () => {
  it('creates, lists, and retrieves conversations for the caller', async () => {
    const { agent } = await setup('as1@example.com')
    const id = await newConversation(agent)

    const list = await agent.get(base)
    expect(list.body.data.map((c: { id: string }) => c.id)).toEqual([id])

    const detail = await agent.get(`${base}/${id}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.messages).toEqual([])
  })

  it('answers a message and stores both the question and the reply with sources', async () => {
    const { agent } = await setup('as2@example.com')
    const contact = await agent.post('/api/v1/contacts').send({ fullName: 'Sarah Johnson' })
    await agent.post(`/api/v1/contacts/${contact.body.data.id}/notes`).send({ content: 'Budget is 50 million.' })
    const id = await newConversation(agent)

    const res = await agent.post(`${base}/${id}/messages`).send({ content: 'What budget did she mention?', contactId: contact.body.data.id })
    expect(res.status).toBe(201)
    expect(res.body.data.userMessage).toMatchObject({ role: 'user', content: 'What budget did she mention?' })
    expect(res.body.data.assistantMessage).toMatchObject({ role: 'assistant' })
    expect(res.body.data.assistantMessage.sources).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: 'contact', label: 'Sarah Johnson' })]),
    )

    // The model was given the contact's note, so the answer can cite it.
    const prompt = fake.lastRequest!.messages.at(-1)!.content
    expect(prompt).toContain('Budget is 50 million.')
  })

  it('sets the conversation title from the first question', async () => {
    const { agent } = await setup('as3@example.com')
    const id = await newConversation(agent)
    await agent.post(`${base}/${id}/messages`).send({ content: 'Which deals should I prioritize?' })

    const detail = await agent.get(`${base}/${id}`)
    expect(detail.body.data.title).toBe('Which deals should I prioritize?')
  })

  it('keeps earlier turns in the history sent to the model', async () => {
    const { agent } = await setup('as4@example.com')
    const id = await newConversation(agent)
    await agent.post(`${base}/${id}/messages`).send({ content: 'First question' })
    await agent.post(`${base}/${id}/messages`).send({ content: 'Second question' })

    const messages = fake.lastRequest!.messages
    expect(messages.map((m) => m.content)).toEqual(expect.arrayContaining(['First question']))
    expect(messages.filter((m) => m.role === 'user').length).toBe(2)
  })

  it('stores the question but no reply when the provider fails, and the retry succeeds', async () => {
    const { agent } = await setup('as5@example.com')
    const id = await newConversation(agent)
    fake.failWith = new AIProviderError('AI_UNAVAILABLE', 'AI provider is unreachable', true)

    const failed = await agent.post(`${base}/${id}/messages`).send({ content: 'Anyone there?' })
    expect(failed.status).toBe(503)
    expect(failed.body.error.code).toBe('AI_UNAVAILABLE')

    const messages = await prisma.message.findMany({ where: { conversationId: id } })
    expect(messages.map((m) => m.role)).toEqual(['user'])

    fake.failWith = null
    const retry = await agent.post(`${base}/${id}/messages`).send({ content: 'Anyone there?' })
    expect(retry.status).toBe(201)
  })

  it('returns 422 for a contact from another workspace and stores nothing', async () => {
    const owner = await setup('as6a@example.com')
    const other = await setup('as6b@example.com')
    const foreign = await owner.agent.post('/api/v1/contacts').send({ fullName: 'Foreign' })
    const id = await newConversation(other.agent)

    const res = await other.agent.post(`${base}/${id}/messages`).send({ content: 'Tell me', contactId: foreign.body.data.id })
    expect(res.status).toBe(422)
    expect(await prisma.message.count({ where: { conversationId: id } })).toBe(0)
  })

  it('hides another user conversation in the same workspace', async () => {
    const { agent, workspaceId } = await setup('as7a@example.com')
    const id = await newConversation(agent)

    // A teammate in the same workspace with a real password must still get 404 for this conversation.
    const teammate = await prisma.user.create({
      data: { name: 'Teammate', email: 'as7b@example.com', passwordHash: await bcrypt.hash(PASSWORD, 4) },
    })
    await prisma.workspaceMember.create({ data: { workspaceId, userId: teammate.id, role: 'member' } })
    const teammateAgent = await loginAgent(app, 'as7b@example.com')

    expect((await teammateAgent.get(`${base}/${id}`)).status).toBe(404)
    expect((await teammateAgent.post(`${base}/${id}/messages`).send({ content: 'hi' })).status).toBe(404)
    expect((await teammateAgent.get(base)).body.data).toEqual([])
  })

  it('returns 404 for a conversation in another workspace', async () => {
    const owner = await setup('as8a@example.com')
    const intruder = await setup('as8b@example.com')
    const id = await newConversation(owner.agent)

    expect((await intruder.agent.get(`${base}/${id}`)).status).toBe(404)
    expect((await intruder.agent.post(`${base}/${id}/messages`).send({ content: 'hi' })).status).toBe(404)
    expect((await intruder.agent.delete(`${base}/${id}`)).status).toBe(404)
  })

  it('deletes a conversation and its messages', async () => {
    const { agent } = await setup('as9@example.com')
    const id = await newConversation(agent)
    await agent.post(`${base}/${id}/messages`).send({ content: 'Hello' })

    expect((await agent.delete(`${base}/${id}`)).status).toBe(204)
    expect(await prisma.message.count({ where: { conversationId: id } })).toBe(0)
  })

  it('deletes one message without touching the rest of the thread', async () => {
    const { agent } = await setup('as10@example.com')
    const id = await newConversation(agent)
    await agent.post(`${base}/${id}/messages`).send({ content: 'First' })
    const second = await agent.post(`${base}/${id}/messages`).send({ content: 'Second' })

    expect((await agent.delete(`${base}/${id}/messages/${second.body.data.userMessage.id}`)).status).toBe(204)

    const detail = await agent.get(`${base}/${id}`)
    const contents = detail.body.data.messages.map((m: { content: string }) => m.content)
    expect(contents).not.toContain('Second')
    expect(contents).toContain('First')
  })

  it('returns 404 when deleting a message from another user conversation', async () => {
    const owner = await setup('as11a@example.com')
    const intruder = await setup('as11b@example.com')
    const id = await newConversation(owner.agent)
    const sent = await owner.agent.post(`${base}/${id}/messages`).send({ content: 'Private' })

    const res = await intruder.agent.delete(`${base}/${id}/messages/${sent.body.data.userMessage.id}`)
    expect(res.status).toBe(404)
    expect(await prisma.message.count({ where: { conversationId: id } })).toBe(2)
  })
})
