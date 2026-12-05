import rateLimit from 'express-rate-limit'
import { fail } from '../utils/response.js'

export interface RateLimitOptions {
  windowMs: number
  limit: number
}

export function createRateLimiter({ windowMs, limit }: RateLimitOptions) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json(fail('RATE_LIMITED', 'Too many requests, please try again later'))
    },
  })
}
