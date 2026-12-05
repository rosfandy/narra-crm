import { Router, type Request, type Response } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody } from '../../middleware/validate.middleware.js'
import { ok } from '../../utils/response.js'
import { updatePreferencesSchema, updateProfileSchema } from './settings.schemas.js'
import * as settingsService from './settings.service.js'

export function createSettingsRouter(jwtSecret: string) {
  const router = Router()

  router.use(requireAuth(jwtSecret))

  router.get('/profile', async (req: Request, res: Response) => {
    res.json(ok(await settingsService.getProfile(req.auth!.userId)))
  })

  router.patch('/profile', validateBody(updateProfileSchema), async (req: Request, res: Response) => {
    res.json(ok(await settingsService.updateProfile(req.auth!.userId, req.body)))
  })

  router.get('/preferences', async (req: Request, res: Response) => {
    res.json(ok(await settingsService.getPreferences(req.auth!.userId)))
  })

  router.patch('/preferences', validateBody(updatePreferencesSchema), async (req: Request, res: Response) => {
    res.json(ok(await settingsService.updatePreferences(req.auth!.userId, req.body)))
  })

  return router
}
