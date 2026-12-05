import type { RequestHandler } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database.js'
import { SESSION_COOKIE } from '../config/session.js'
import { AppError } from '../utils/errors.js'

export interface AuthContext {
  userId: string
  workspaceId: string
  role: 'owner' | 'admin' | 'member'
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext
    }
  }
}

const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Authentication required')

// Verifies the session JWT and resolves the caller's workspace from membership.
export function requireAuth(jwtSecret: string): RequestHandler {
  return async (req, _res, next) => {
    const token: string | undefined = req.cookies?.[SESSION_COOKIE]
    if (!token) return next(unauthorized())

    let sub: string
    try {
      sub = (jwt.verify(token, jwtSecret) as { sub: string }).sub
    } catch {
      return next(new AppError(401, 'UNAUTHORIZED', 'Session expired or invalid'))
    }

    const membership = await prisma.workspaceMember.findFirst({
      where: { userId: sub },
      orderBy: { createdAt: 'asc' },
      select: { workspaceId: true, role: true },
    })
    if (!membership) return next(unauthorized())

    req.auth = { userId: sub, workspaceId: membership.workspaceId, role: membership.role }
    next()
  }
}
