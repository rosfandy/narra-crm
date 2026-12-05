import { Router, type Request, type Response } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody, validateParams } from '../../middleware/validate.middleware.js'
import type { LLMProvider } from '../../services/ai/providers/provider.interface.js'
import { idOf } from '../../utils/request.js'
import { ok } from '../../utils/response.js'
import { conversationParamsSchema, messageParamsSchema, sendMessageSchema } from './assistant.schemas.js'
import * as assistantService from './assistant.service.js'

export interface AssistantRouterOptions {
  jwtSecret: string
  // Called per message, so a missing AI config fails only the assistant, not the rest of the API.
  getProvider: () => LLMProvider
  temperature: number
  maxTokens: number
}

export function createAssistantRouter(opts: AssistantRouterOptions) {
  const router = Router()
  const byId = validateParams(conversationParamsSchema)
  const byMessageId = validateParams(messageParamsSchema)

  router.use(requireAuth(opts.jwtSecret))

  router.get('/conversations', async (req: Request, res: Response) => {
    res.json(ok(await assistantService.listConversations(req.auth!.workspaceId, req.auth!.userId)))
  })

  router.post('/conversations', async (req: Request, res: Response) => {
    res.status(201).json(ok(await assistantService.createConversation(req.auth!.workspaceId, req.auth!.userId)))
  })

  router.get('/conversations/:id', byId, async (req: Request, res: Response) => {
    res.json(ok(await assistantService.getConversation(req.auth!.workspaceId, req.auth!.userId, idOf(req))))
  })

  router.delete('/conversations/:id', byId, async (req: Request, res: Response) => {
    await assistantService.deleteConversation(req.auth!.workspaceId, req.auth!.userId, idOf(req))
    res.status(204).end()
  })

  router.delete('/conversations/:id/messages/:messageId', byMessageId, async (req: Request, res: Response) => {
    await assistantService.deleteMessage(
      req.auth!.workspaceId,
      req.auth!.userId,
      idOf(req),
      req.params.messageId as string,
    )
    res.status(204).end()
  })

  router.post(
    '/conversations/:id/messages',
    byId,
    validateBody(sendMessageSchema),
    async (req: Request, res: Response) => {
      const result = await assistantService.sendMessage(
        req.auth!.workspaceId,
        req.auth!.userId,
        idOf(req),
        req.body,
        opts.getProvider(),
        { temperature: opts.temperature, maxTokens: opts.maxTokens },
      )
      res.status(201).json(ok(result))
    },
  )

  return router
}
