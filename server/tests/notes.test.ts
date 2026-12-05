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

async function setup(email: string) {
  await registerUser(app, email)
  const agent = await loginAgent(app, email)
  const contact = await agent.post('/api/v1/contacts').send({ fullName: 'Note Subject' })
  return { agent, contactId: contact.body.data.id as string }
}

describe('contact notes', () => {
  it('adding a note updates lastInteractionAt and writes one note_added activity', async () => {
    const { agent, contactId } = await setup('note1@example.com')
    expect((await agent.get(`/api/v1/contacts/${contactId}`)).body.data.lastInteractionAt).toBeNull()

    const res = await agent.post(`/api/v1/contacts/${contactId}/notes`).send({ content: 'Called today' })
    expect(res.status).toBe(201)

    const contact = await prisma.contact.findUniqueOrThrow({ where: { id: contactId } })
    expect(contact.lastInteractionAt).not.toBeNull()

    const activities = await prisma.activity.findMany({ where: { entityId: contactId, activityType: 'note_added' } })
    expect(activities).toHaveLength(1)
  })

  it('edits and deletes a note, logging each change', async () => {
    const { agent, contactId } = await setup('note2@example.com')
    const note = await agent.post(`/api/v1/contacts/${contactId}/notes`).send({ content: 'First' })
    const noteId = note.body.data.id as string

    const edited = await agent.patch(`/api/v1/contacts/${contactId}/notes/${noteId}`).send({ content: 'Edited' })
    expect(edited.body.data.content).toBe('Edited')

    const removed = await agent.delete(`/api/v1/contacts/${contactId}/notes/${noteId}`)
    expect(removed.status).toBe(204)

    const types = (await prisma.activity.findMany({ where: { entityId: contactId } })).map((a) => a.activityType)
    expect(types).toEqual(expect.arrayContaining(['note_added', 'note_updated', 'note_deleted']))
  })

  it('returns 404 when listing or creating notes on a contact from another workspace', async () => {
    const { contactId } = await setup('note3a@example.com')
    await registerUser(app, 'note3b@example.com')
    const other = await loginAgent(app, 'note3b@example.com')

    const list = await other.get(`/api/v1/contacts/${contactId}/notes`)
    expect(list.status).toBe(404)

    const create = await other.post(`/api/v1/contacts/${contactId}/notes`).send({ content: 'Intrude' })
    expect(create.status).toBe(404)
  })

  it('returns 404 when editing a note through a contact it does not belong to', async () => {
    const { agent, contactId } = await setup('note4@example.com')
    const otherContact = await agent.post('/api/v1/contacts').send({ fullName: 'Other' })
    const note = await agent.post(`/api/v1/contacts/${contactId}/notes`).send({ content: 'Mine' })

    const res = await agent
      .patch(`/api/v1/contacts/${otherContact.body.data.id}/notes/${note.body.data.id}`)
      .send({ content: 'Wrong parent' })
    expect(res.status).toBe(404)
  })

  it('rejects an empty note body with 422', async () => {
    const { agent, contactId } = await setup('note5@example.com')
    const empty = await agent.post(`/api/v1/contacts/${contactId}/notes`).send({ content: '   ' })
    expect(empty.status).toBe(422)
  })
})
