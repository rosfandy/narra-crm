import { Router, type Request, type Response } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { ok } from '../../utils/response.js'
import * as dashboardService from './dashboard.service.js'
import { listInsights } from '../insights/insights.service.js'

export function createDashboardRouter(jwtSecret: string) {
  const router = Router()

  router.use(requireAuth(jwtSecret))

  router.get('/overview', async (req: Request, res: Response) => {
    res.json(ok(await dashboardService.getOverview(req.auth!.workspaceId)))
  })

  router.get('/pipeline', async (req: Request, res: Response) => {
    res.json(ok(await dashboardService.getPipelineSummary(req.auth!.workspaceId)))
  })

  router.get('/activities', async (req: Request, res: Response) => {
    res.json(ok(await dashboardService.getRecentActivities(req.auth!.workspaceId)))
  })

  router.get('/tasks', async (req: Request, res: Response) => {
    res.json(ok(await dashboardService.getUpcomingTasks(req.auth!.workspaceId)))
  })

  router.get('/insights', async (req: Request, res: Response) => {
    const insights = await listInsights(req.auth!.workspaceId)
    res.json(ok({ status: 'available', items: insights }))
  })

  return router
}
