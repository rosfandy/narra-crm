import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateParams } from '../../middleware/validate.middleware.js'
import { AppError } from '../../utils/errors.js'
import { ok } from '../../utils/response.js'
import { AIProviderError, type LLMProvider } from '../../services/ai/providers/provider.interface.js'
import * as orchestrator from '../../services/ai/ai-orchestrator.service.js'
import { generateFollowUp } from '../../services/ai/follow-up.service.js'
import type { MemoryService } from '../../services/hindsight/memory.service.js'

export interface AiRouterOptions {
  jwtSecret: string
  // Called per request so a bad AI config degrades only AI routes, not the whole API.
  getProvider: () => LLMProvider
  config: { provider: string; model?: string; baseUrl?: string; temperature: number; maxTokens: number; hasApiKey: boolean }
  memory: MemoryService
}

const contactParams = z.object({ contactId: z.string().uuid() })
const analysisParams = z.object({ analysisId: z.string().uuid() })
const operationParams = z.object({ operationId: z.string().uuid() })

export function createAiRouter(opts: AiRouterOptions) {
  const router = Router()
  router.use(requireAuth(opts.jwtSecret))

  // Turns a missing or broken provider into a 503 with a stable code, instead of a 500.
  const provider = (): LLMProvider => {
    try {
      return opts.getProvider()
    } catch (err) {
      if (err instanceof AIProviderError) throw new AppError(503, err.code, err.message)
      throw err
    }
  }

  router.get('/providers', (_req: Request, res: Response) => {
    res.json(ok([{ id: 'openai-compatible', label: 'OpenAI-compatible endpoint' }, { id: 'fake', label: 'Fake (testing)' }]))
  })

  // Read-only. Provider config comes from env in the MVP (PRD 6.1 allows this); the API key is never returned.
  router.get('/config', (_req: Request, res: Response) => {
    const { hasApiKey, ...rest } = opts.config
    res.json(ok({ ...rest, apiKeyConfigured: hasApiKey, source: 'environment' }))
  })

  router.post('/test-connection', async (_req: Request, res: Response) => {
    const p = provider()
    try {
      await p.generateText({ systemPrompt: 'Reply with the single word: ok', messages: [{ role: 'user', content: 'ping' }], maxTokens: 8 })
      res.json(ok({ status: 'connected', provider: p.name }))
    } catch (err) {
      if (err instanceof AIProviderError) throw new AppError(503, err.code, err.message)
      throw err
    }
  })

  router.post('/contacts/:contactId/analyze', validateParams(contactParams), async (req: Request, res: Response) => {
    const p = provider()
    const row = await orchestrator.analyzeCustomer(
      req.auth!.workspaceId,
      req.params.contactId as string,
      p,
      opts.config.maxTokens,
      opts.config.temperature,
    )
    res.status(201).json(ok(row))
  })

  // Returns a draft the user reviews and edits. It is never sent from the API (PRD 6.6).
  router.post('/contacts/:contactId/follow-up', validateParams(contactParams), async (req: Request, res: Response) => {
    const draft = await generateFollowUp(req.auth!.workspaceId, req.params.contactId as string, provider(), opts.memory, {
      temperature: opts.config.temperature,
      maxTokens: opts.config.maxTokens,
    })
    res.json(ok(draft))
  })

  router.get('/contacts/:contactId/analyses', validateParams(contactParams), async (req: Request, res: Response) => {
    res.json(ok(await orchestrator.listAnalyses(req.auth!.workspaceId, req.params.contactId as string)))
  })

  router.get('/analyses/:analysisId', validateParams(analysisParams), async (req: Request, res: Response) => {
    res.json(ok(await orchestrator.getAnalysis(req.auth!.workspaceId, req.params.analysisId as string)))
  })

  router.get('/operations/:operationId', validateParams(operationParams), async (req: Request, res: Response) => {
    res.json(ok(await orchestrator.getOperation(req.auth!.workspaceId, req.params.operationId as string)))
  })

  return router
}
