import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { createApp } from '../src/app.js'
import { loadEnv } from '../src/config/env.js'
import { TEST_ENV } from './helpers/fixtures.js'

const app = createApp(TEST_ENV)

describe('health', () => {
  it('returns the success envelope', async () => {
    const res = await request(app).get('/api/v1/health')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ success: true, data: { status: 'up' }, meta: null })
  })

  it('returns a JSON error envelope for unknown routes', async () => {
    const res = await request(app).get('/api/v1/nope')
    expect(res.status).toBe(404)
    expect(res.body.success).toBe(false)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })

  it('rejects missing JWT_SECRET with a clear message', () => {
    expect(() => loadEnv({ CORS_ORIGIN: 'x' })).toThrow(/JWT_SECRET/)
  })
})
