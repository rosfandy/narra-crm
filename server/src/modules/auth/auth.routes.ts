import { Router, type RequestHandler } from 'express'
import { requireAuth } from '../../middleware/auth.middleware.js'
import { validateBody } from '../../middleware/validate.middleware.js'
import { createAuthController } from './auth.controller.js'
import { loginSchema, registerSchema } from './auth.schemas.js'

export interface AuthRouterOptions {
  jwtSecret: string
  secureCookie: boolean
  authLimiter: RequestHandler
}

export function createAuthRouter(opts: AuthRouterOptions) {
  const router = Router()
  const c = createAuthController(opts)

  router.post('/register', opts.authLimiter, validateBody(registerSchema), c.register)
  router.post('/login', opts.authLimiter, validateBody(loginSchema), c.login)
  router.post('/logout', c.logout)
  router.get('/me', requireAuth(opts.jwtSecret), c.me)

  return router
}
