import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validate.middleware.js'
import type { MemoryService } from '../../services/hindsight/memory.service.js'
import { ok } from '../../utils/response.js'

const contactParams = z.object({ contactId: z.string().uuid() })
const noteBody = z.object({ noteId: z.string().uuid() })
const queryBody = z.object({ query: z.string().trim().min(1).max(1000) })

export function createMemoryRouter(opts: { jwtSecret: string; memory: MemoryService }) {
  const router = Router()
  const byContact = validateParams(contactParams)

  router.use(requireAuth(opts.jwtSecret))

  // Status never fails the request: the UI uses it to show whether memory is connected.
  router.get('/status', async (_req: Request, res: Response) => {
    res.json(ok(await opts.memory.status()))
  })

  router.get('/contacts/:contactId/history', byContact, async (req: Request, res: Response) => {
    res.json(ok(await opts.memory.history(req.auth!.workspaceId, req.params.contactId as string)))
  })

  router.post(
    '/contacts/:contactId/retain',
    byContact,
    validateBody(noteBody),
    async (req: Request, res: Response) => {
      const ref = await opts.memory.retainNote(
        req.auth!.workspaceId,
        req.params.contactId as string,
        req.body.noteId as string,
      )
      res.status(201).json(ok(ref))
    },
  )

  router.post('/contacts/:contactId/recall', byContact, validateBody(queryBody), async (req: Request, res: Response) => {
    res.json(ok(await opts.memory.recall(req.auth!.workspaceId, req.params.contactId as string, req.body.query)))
  })

  router.post('/contacts/:contactId/reflect', byContact, validateBody(queryBody), async (req: Request, res: Response) => {
    res.json(ok(await opts.memory.reflect(req.auth!.workspaceId, req.params.contactId as string, req.body.query)))
  })

  return router
}
