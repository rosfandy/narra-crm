import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validate.middleware.js'
import { pipelineController as c } from './pipeline.controller.js'
import { createStageSchema, reorderSchema, stageIdParamsSchema, updateStageSchema } from './pipeline.schemas.js'

export function createPipelineRouter(jwtSecret: string) {
  const router = Router()
  const byId = validateParams(stageIdParamsSchema)

  router.use(requireAuth(jwtSecret))

  router.get('/stages', c.list)
  router.post('/stages', validateBody(createStageSchema), c.create)
  // Declared before /stages/:id so "reorder" is not read as a stage id.
  router.patch('/stages/reorder', validateBody(reorderSchema), c.reorder)
  router.patch('/stages/:id', byId, validateBody(updateStageSchema), c.update)
  router.delete('/stages/:id', byId, c.remove)

  return router
}
