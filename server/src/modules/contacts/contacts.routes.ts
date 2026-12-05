import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.middleware.js'
import { paginationSchema } from '../../utils/pagination.js'
import { notesController } from '../notes/notes.controller.js'
import { contactsController as c } from './contacts.controller.js'
import { contactIdParamsSchema, createContactSchema, listContactsQuerySchema, updateContactSchema } from './contacts.schemas.js'

const noteBodySchema = z.object({ content: z.string().trim().min(1).max(10_000) })
const noteParamsSchema = z.object({ id: z.string().uuid(), noteId: z.string().uuid() })

export function createContactsRouter(jwtSecret: string) {
  const router = Router()
  const byId = validateParams(contactIdParamsSchema)
  const byNote = validateParams(noteParamsSchema)

  router.use(requireAuth(jwtSecret))

  router.get('/', validateQuery(listContactsQuerySchema), c.list)
  router.post('/', validateBody(createContactSchema), c.create)
  router.get('/:id', byId, c.get)
  router.patch('/:id', byId, validateBody(updateContactSchema), c.update)
  router.delete('/:id', byId, c.remove)
  router.get('/:id/activities', byId, validateQuery(paginationSchema), c.activities)
  router.get('/:id/deals', byId, validateQuery(paginationSchema), c.deals)
  router.get('/:id/tasks', byId, validateQuery(paginationSchema), c.tasks)

  router.get('/:id/notes', byId, validateQuery(paginationSchema), notesController.list)
  router.post('/:id/notes', byId, validateBody(noteBodySchema), notesController.create)
  router.patch('/:id/notes/:noteId', byNote, validateBody(noteBodySchema), notesController.update)
  router.delete('/:id/notes/:noteId', byNote, notesController.remove)

  return router
}
