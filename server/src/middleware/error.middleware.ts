import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../utils/errors.js'
import { fail } from '../utils/response.js'
import { AIProviderError } from '../services/ai/providers/provider.interface.js'
import { HindsightError } from '../services/hindsight/hindsight.client.js'

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json(fail('NOT_FOUND', 'Route not found'))
}

// Express requires four args to recognise this as an error handler.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json(fail(err.code, err.message, err.details))
  }
  // Provider failures are expected operational states: 503 with a stable code, and the CRM is unaffected.
  if (err instanceof AIProviderError) {
    return res.status(503).json(fail(err.code, err.message, [{ retryable: err.retryable }]))
  }
  // Memory outages are also 503: CRM routes never call Hindsight, so only memory endpoints reach this.
  if (err instanceof HindsightError) {
    return res.status(503).json(fail(err.code, err.message, [{ retryable: err.retryable }]))
  }
  // Body-parser errors (malformed JSON, oversized body) carry an HTTP status.
  const httpErr = err as { status?: number; type?: string }
  if (httpErr.type === 'entity.parse.failed') {
    return res.status(400).json(fail('BAD_REQUEST', 'Malformed JSON body'))
  }
  if (httpErr.type === 'entity.too.large') {
    return res.status(413).json(fail('PAYLOAD_TOO_LARGE', 'Request body is too large'))
  }
  console.error(err)
  return res.status(500).json(fail('INTERNAL_ERROR', 'Something went wrong'))
}
