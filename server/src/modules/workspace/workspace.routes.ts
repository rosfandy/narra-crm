import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody } from '../../middleware/validate.middleware.js'
import { workspaceController as c } from './workspace.controller.js'
import { updateWorkspaceSchema } from './workspace.schemas.js'

export function createWorkspaceRouter(jwtSecret: string) {
  const router = Router()
  router.use(requireAuth(jwtSecret))

  router.get('/', c.get)
  router.patch('/', validateBody(updateWorkspaceSchema), c.update)
  router.get('/members', c.members)

  return router
}
