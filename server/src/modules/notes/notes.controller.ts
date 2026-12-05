import type { Request, Response } from 'express'
import type { PaginationParams } from '../../utils/pagination.js'
import { idOf, queryOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import * as notesService from './notes.service.js'

// Routes nest notes under a contact: :id is the contact, :noteId is the note.
const noteIdOf = (req: Request) => req.params.noteId as string

export const notesController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await notesService.listNotes(
      req.auth!.workspaceId,
      idOf(req),
      queryOf<PaginationParams>(res),
    )
    res.json(ok(items, meta))
  },

  async create(req: Request, res: Response) {
    const note = await notesService.createNote(req.auth!.workspaceId, req.auth!.userId, idOf(req), req.body.content)
    res.status(201).json(ok(note))
  },

  async update(req: Request, res: Response) {
    const note = await notesService.updateNote(
      req.auth!.workspaceId,
      req.auth!.userId,
      idOf(req),
      noteIdOf(req),
      req.body.content,
    )
    res.json(ok(note))
  },

  async remove(req: Request, res: Response) {
    await notesService.deleteNote(req.auth!.workspaceId, req.auth!.userId, idOf(req), noteIdOf(req))
    res.status(204).end()
  },
}
