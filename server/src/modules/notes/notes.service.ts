import type { Prisma } from '@prisma/client'
import { prisma } from '../../config/database.js'
import { recordActivity } from '../../services/activity-recorder.js'
import { scopeTo } from '../../services/workspace-scope.js'
import { notFound } from '../../utils/errors.js'
import { toMeta, toPrismaPage, type PaginationParams } from '../../utils/pagination.js'

const noteSelect = { id: true, contactId: true, authorId: true, content: true, createdAt: true, updatedAt: true } as const

type Db = Prisma.TransactionClient | typeof prisma

// Notes are scoped through their contact, so a note id from another workspace reads as not found.
async function requireContact(db: Db, workspaceId: string, contactId: string) {
  const contact = await db.contact.findFirst({
    where: { id: contactId, ...scopeTo(workspaceId) },
    select: { id: true, fullName: true },
  })
  if (!contact) throw notFound('Contact not found')
  return contact
}

async function requireNote(db: Db, workspaceId: string, contactId: string, noteId: string) {
  const note = await db.note.findFirst({
    where: { id: noteId, contactId, ...scopeTo(workspaceId) },
    select: noteSelect,
  })
  if (!note) throw notFound('Note not found')
  return note
}

export async function listNotes(workspaceId: string, contactId: string, page: PaginationParams) {
  await requireContact(prisma, workspaceId, contactId)
  const where = { ...scopeTo(workspaceId), contactId }
  const [items, total] = await prisma.$transaction([
    prisma.note.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      ...toPrismaPage(page),
      select: noteSelect,
    }),
    prisma.note.count({ where }),
  ])
  return { items, meta: toMeta(page.page, page.limit, total) }
}

// Adding a note also marks the contact's last interaction, in the same transaction.
export function createNote(workspaceId: string, actorId: string, contactId: string, content: string) {
  return prisma.$transaction(async (tx) => {
    const contact = await requireContact(tx, workspaceId, contactId)
    const note = await tx.note.create({
      data: { workspaceId, contactId, authorId: actorId, content },
      select: noteSelect,
    })
    await tx.contact.update({ where: { id: contactId }, data: { lastInteractionAt: new Date() } })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'contact',
      entityId: contactId,
      activityType: 'note_added',
      description: `Note added to "${contact.fullName}"`,
      metadata: { noteId: note.id },
    })
    return note
  })
}

export function updateNote(workspaceId: string, actorId: string, contactId: string, noteId: string, content: string) {
  return prisma.$transaction(async (tx) => {
    const contact = await requireContact(tx, workspaceId, contactId)
    await requireNote(tx, workspaceId, contactId, noteId)
    const note = await tx.note.update({ where: { id: noteId }, data: { content }, select: noteSelect })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'contact',
      entityId: contactId,
      activityType: 'note_updated',
      description: `Note updated on "${contact.fullName}"`,
      metadata: { noteId },
    })
    return note
  })
}

export function deleteNote(workspaceId: string, actorId: string, contactId: string, noteId: string) {
  return prisma.$transaction(async (tx) => {
    const contact = await requireContact(tx, workspaceId, contactId)
    await requireNote(tx, workspaceId, contactId, noteId)
    await tx.note.delete({ where: { id: noteId } })
    await recordActivity(tx, {
      workspaceId,
      actorId,
      entityType: 'contact',
      entityId: contactId,
      activityType: 'note_deleted',
      description: `Note deleted on "${contact.fullName}"`,
      metadata: { noteId },
    })
  })
}
