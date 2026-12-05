import type { NextFunction, Request, Response } from 'express'
import type { ZodError, ZodType } from 'zod'
import { AppError } from '../utils/errors.js'

function toValidationError(error: ZodError) {
  const details = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))
  return new AppError(422, 'VALIDATION_ERROR', 'Invalid request data', details)
}

// Validates req.body and replaces it with the parsed value.
export const validateBody =
  <T>(schema: ZodType<T>) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body)
    if (!parsed.success) return next(toValidationError(parsed.error))
    req.body = parsed.data
    next()
  }

// Express 5 makes req.query read-only, so the parsed value goes to res.locals.query.
export const validateQuery =
  <T>(schema: ZodType<T>) =>
  (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.query)
    if (!parsed.success) return next(toValidationError(parsed.error))
    res.locals.query = parsed.data
    next()
  }

// Checks route params (e.g. :id must be a UUID) before they reach Postgres.
export const validateParams =
  <T>(schema: ZodType<T>) =>
  (req: Request, _res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.params)
    if (!parsed.success) return next(toValidationError(parsed.error))
    next()
  }
