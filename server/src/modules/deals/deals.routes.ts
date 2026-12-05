import { Router } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams, validateQuery } from '../../middleware/validate.middleware.js'
import { paginationSchema } from '../../utils/pagination.js'
import { dealsController as c } from './deals.controller.js'
import {
  changeStageSchema,
  createDealSchema,
  dealIdParamsSchema,
  listDealsQuerySchema,
  updateDealSchema,
} from './deals.schemas.js'

export function createDealsRouter(jwtSecret: string) {
  const router = Router()
  const byId = validateParams(dealIdParamsSchema)

  router.use(requireAuth(jwtSecret))

  router.get('/', validateQuery(listDealsQuerySchema), c.list)
  router.post('/', validateBody(createDealSchema), c.create)
  router.get('/:id', byId, c.get)
  router.patch('/:id', byId, validateBody(updateDealSchema), c.update)
  router.delete('/:id', byId, c.remove)
  router.patch('/:id/stage', byId, validateBody(changeStageSchema), c.changeStage)
  router.get('/:id/activities', byId, validateQuery(paginationSchema), c.activities)

  return router
}
