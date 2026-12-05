import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validate.middleware.js'
import type { LLMProvider } from '../../services/ai/providers/provider.interface.js'
import { analyzeCustomer } from '../../services/ai/ai-orchestrator.service.js'
import { ok } from '../../utils/response.js'
import { INSIGHT_CATEGORIES } from './insights.service.js'
import * as insightsService from './insights.service.js'

const idParams = z.object({ id: z.string().uuid() })
const generateBody = z.object({ contactId: z.string().uuid() })

export function createInsightsRouter(opts: { jwtSecret: string; getProvider: () => LLMProvider; maxTokens: number; temperature: number }) {
  const router = Router()

  router.use(requireAuth(opts.jwtSecret))

  router.get('/', async (req: Request, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined
    if (category && !INSIGHT_CATEGORIES.includes(category as never)) {
      return res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Unknown category', details: [] } })
    }
    res.json(ok(await insightsService.listInsights(req.auth!.workspaceId, { category })))
  })

  router.get('/:id', validateParams(idParams), async (req: Request, res: Response) => {
    res.json(ok(await insightsService.getInsight(req.auth!.workspaceId, req.params.id as string)))
  })

  // Generating insights means running the customer analysis, which derives and stores them.
  router.post('/generate', validateBody(generateBody), async (req: Request, res: Response) => {
    await analyzeCustomer(req.auth!.workspaceId, req.body.contactId, opts.getProvider(), opts.maxTokens, opts.temperature)
    res.json(ok(await insightsService.listInsights(req.auth!.workspaceId, { contactId: req.body.contactId })))
  })

  router.delete('/:id', validateParams(idParams), async (req: Request, res: Response) => {
    await insightsService.deleteInsight(req.auth!.workspaceId, req.params.id as string)
    res.status(204).end()
  })

  return router
}
