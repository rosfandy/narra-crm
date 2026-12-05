import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.middleware.js'
import { tasksController as c } from './tasks.controller.js'
import { createTaskSchema, listTasksQuerySchema, taskIdParamsSchema, updateTaskSchema } from './tasks.schemas.js'

export function createTasksRouter(jwtSecret: string) {
  const router = Router()
  const byId = validateParams(taskIdParamsSchema)

  router.use(requireAuth(jwtSecret))

  router.get('/', validateQuery(listTasksQuerySchema), c.list)
  router.post('/', validateBody(createTaskSchema), c.create)
  router.get('/:id', byId, c.get)
  router.patch('/:id', byId, validateBody(updateTaskSchema), c.update)
  router.delete('/:id', byId, c.remove)
  router.patch('/:id/complete', byId, c.complete)
  router.patch('/:id/reopen', byId, c.reopen)

  return router
}
