import { Router, type Request, type Response } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateQuery } from '../../middleware/validate.middleware.js'
import { queryOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import { listActivitiesQuerySchema, type ListActivitiesQuery } from './activities.schemas.js'
import * as activitiesService from './activities.service.js'

export const activitiesController = {
  async list(req: Request, res: Response) {
    const { items, meta } = await activitiesService.listActivities(req.auth!.workspaceId, queryOf<ListActivitiesQuery>(res))
    res.json(ok(items, meta))
  },
}

export function createActivitiesRouter(jwtSecret: string) {
  const router = Router()

  router.use(requireAuth(jwtSecret))
  router.get('/', validateQuery(listActivitiesQuerySchema), activitiesController.list)

  return router
}
