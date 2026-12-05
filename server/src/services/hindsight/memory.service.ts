import { prisma } from '../../config/database.js'
import { scopeTo } from '../workspace-scope.js'
import { notFound } from '../../utils/errors.js'
import type { HindsightClient } from './hindsight.client.js'
import { HindsightError } from './hindsight.client.js'

// PRD 6.3: one memory bank per customer, so recall cannot leak facts across customers or workspaces.
export function memoryScope(workspaceId: string, contactId: string) {
  return `workspace:${workspaceId}:contact:${contactId}`
}

async function requireContact(workspaceId: string, contactId: string) {
  const contact = await prisma.contact.findFirst({
    where: { id: contactId, ...scopeTo(workspaceId) },
    select: { id: true, fullName: true },
  })
  if (!contact) throw notFound('Contact not found')
  return contact
}

// Routes call these functions. Only this module talks to the Hindsight client.
export function createMemoryService(client: HindsightClient | null) {
  function requireClient(): HindsightClient {
    if (!client) {
      throw new HindsightError('HINDSIGHT_NOT_CONFIGURED', 'Memory is not configured on this server', false)
    }
    return client
  }

  return {
    async status() {
      if (!client) return { configured: false, status: 'not_configured' as const }
      try {
        await client.health()
        return { configured: true, status: 'connected' as const }
      } catch (err) {
        const code = err instanceof HindsightError ? err.code : 'HINDSIGHT_UNAVAILABLE'
        return { configured: true, status: 'unavailable' as const, code }
      }
    },

    // Retain is keyed by note: the note id is the Hindsight document id, so a repeat retain replaces
    // rather than duplicates. A note already retained is returned without a second call.
    async retainNote(workspaceId: string, contactId: string, noteId: string) {
      const contact = await requireContact(workspaceId, contactId)
      const note = await prisma.note.findFirst({
        where: { id: noteId, contactId, ...scopeTo(workspaceId) },
        select: { id: true, content: true, createdAt: true },
      })
      if (!note) throw notFound('Note not found')

      const existing = await prisma.customerMemoryRef.findUnique({
        where: { contactId_sourceNoteId: { contactId, sourceNoteId: noteId } },
      })
      if (existing?.status === 'retained') return existing

      const bankId = memoryScope(workspaceId, contactId)
      const ref = await prisma.customerMemoryRef.upsert({
        where: { contactId_sourceNoteId: { contactId, sourceNoteId: noteId } },
        create: { workspaceId, contactId, sourceNoteId: noteId, hindsightBankId: bankId, status: 'pending' },
        update: { status: 'pending', hindsightBankId: bankId },
      })

      try {
        await requireClient().retain(bankId, {
          items: [
            {
              content: note.content,
              context: `CRM note about ${contact.fullName}`,
              document_id: noteId,
              timestamp: note.createdAt.toISOString(),
              metadata: { workspaceId, contactId, noteId },
            },
          ],
          async: false,
        })
      } catch (err) {
        await prisma.customerMemoryRef.update({ where: { id: ref.id }, data: { status: 'failed' } })
        throw err
      }

      return prisma.customerMemoryRef.update({
        where: { id: ref.id },
        data: { status: 'retained', externalMemoryId: noteId },
      })
    },

    async recall(workspaceId: string, contactId: string, query: string) {
      await requireContact(workspaceId, contactId)
      const res = await requireClient().recall(memoryScope(workspaceId, contactId), { query, budget: 'mid' })
      return {
        found: res.results.length > 0,
        results: res.results.map((r) => ({
          id: r.id,
          text: r.text,
          type: r.type ?? null,
          context: r.context ?? null,
          documentId: r.document_id ?? null,
        })),
      }
    },

    async reflect(workspaceId: string, contactId: string, query: string) {
      await requireContact(workspaceId, contactId)
      const res = await requireClient().reflect(memoryScope(workspaceId, contactId), { query, budget: 'mid' })
      return { text: res.text }
    },

    async history(workspaceId: string, contactId: string) {
      await requireContact(workspaceId, contactId)
      return prisma.customerMemoryRef.findMany({
        where: { contactId, ...scopeTo(workspaceId) },
        orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
        take: 100,
        select: {
          id: true,
          sourceNoteId: true,
          status: true,
          hindsightBankId: true,
          createdAt: true,
          updatedAt: true,
        },
      })
    },
  }
}

export type MemoryService = ReturnType<typeof createMemoryService>
