import type { Request, Response } from 'express'
import { SESSION_COOKIE, SESSION_TTL_MS, sessionCookieOptions } from '../../config/session.js'
import { ok } from '../../utils/response.js'
import * as authService from './auth.service.js'

export interface AuthControllerOptions {
  jwtSecret: string
  secureCookie: boolean
}

export function createAuthController({ jwtSecret, secureCookie }: AuthControllerOptions) {
  const cookieOptions = { ...sessionCookieOptions(secureCookie), maxAge: SESSION_TTL_MS }

  return {
    async register(req: Request, res: Response) {
      const user = await authService.register(req.body)
      res.status(201).json(ok(authService.toPublicUser(user)))
    },

    async login(req: Request, res: Response) {
      const user = await authService.authenticate(req.body.email, req.body.password)
      res.cookie(SESSION_COOKIE, authService.signSessionToken(user.id, jwtSecret), cookieOptions)
      res.json(ok(authService.toPublicUser(user)))
    },

    logout(_req: Request, res: Response) {
      res.clearCookie(SESSION_COOKIE, sessionCookieOptions(secureCookie))
      res.status(204).end()
    },

    async me(req: Request, res: Response) {
      const { user, workspace } = await authService.getCurrentUser(req.auth!.userId, req.auth!.workspaceId)
      res.json(ok({ ...user, workspace }))
    },
  }
}
