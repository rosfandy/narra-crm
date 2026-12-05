import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { prisma } from '../src/config/database.js'
import { createApp } from '../src/app.js'
import { TEST_ENV, createTestApp, loginAgent, PASSWORD, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/auth'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('register', () => {
  it('creates the user, an owned workspace, and the six default stages without leaking the hash', async () => {
    const res = await registerUser(app, 'sarah@example.com', 'Sarah')
    expect(res.status).toBe(201)
    expect(res.body.data).toMatchObject({ name: 'Sarah', email: 'sarah@example.com' })
    expect(JSON.stringify(res.body)).not.toMatch(/password/i)

    const stages = await prisma.pipelineStage.findMany({ orderBy: { position: 'asc' }, select: { name: true, isWon: true, isLost: true } })
    expect(stages.map((s) => s.name)).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
    expect(stages.find((s) => s.name === 'Won')?.isWon).toBe(true)
    expect(stages.find((s) => s.name === 'Lost')?.isLost).toBe(true)
  })

  it('returns 409 for a duplicate email', async () => {
    await registerUser(app, 'dup@example.com')
    const res = await registerUser(app, 'dup@example.com')
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('CONFLICT')
  })

  it('returns 422 when the password is shorter than 8 characters', async () => {
    const res = await request(app).post(`${base}/register`).send({ name: 'A', email: 'a@example.com', password: 'short' })
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('stores a bcrypt hash, never the plain password', async () => {
    await registerUser(app, 'hash@example.com')
    const row = await prisma.user.findUniqueOrThrow({ where: { email: 'hash@example.com' } })
    expect(row.passwordHash).not.toBe(PASSWORD)
    expect(row.passwordHash).toMatch(/^\$2[aby]\$/)
  })
})

describe('login, me, logout', () => {
  it('logs in, returns /me with the workspace, then logout ends the session', async () => {
    await registerUser(app, 'flow@example.com', 'Flow')
    const agent = request.agent(app)

    const login = await agent.post(`${base}/login`).send({ email: 'flow@example.com', password: PASSWORD })
    expect(login.status).toBe(200)
    expect(login.body.data).not.toHaveProperty('passwordHash')

    const me = await agent.get(`${base}/me`)
    expect(me.status).toBe(200)
    expect(me.body.data).toMatchObject({ email: 'flow@example.com', workspace: { role: 'owner' } })
    expect(me.body.data).not.toHaveProperty('passwordHash')

    const logout = await agent.post(`${base}/logout`)
    expect(logout.status).toBe(204)

    const after = await agent.get(`${base}/me`)
    expect(after.status).toBe(401)
  })

  it('sets the session cookie as HttpOnly and SameSite=Lax', async () => {
    await registerUser(app, 'cookie@example.com')
    const res = await request(app).post(`${base}/login`).send({ email: 'cookie@example.com', password: PASSWORD })
    const cookie = (res.headers['set-cookie'] as unknown as string[]).find((c) => c.startsWith('narra_session='))
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
  })

  it('returns the same generic 401 for a wrong password and an unknown email', async () => {
    await registerUser(app, 'real@example.com')
    const wrongPw = await request(app).post(`${base}/login`).send({ email: 'real@example.com', password: 'wrong-password' })
    const unknown = await request(app).post(`${base}/login`).send({ email: 'nobody@example.com', password: 'wrong-password' })
    expect(wrongPw.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(wrongPw.body.error.message).toBe(unknown.body.error.message)
  })

  it('returns 401 for a request with no cookie', async () => {
    const res = await request(app).get(`${base}/me`)
    expect(res.status).toBe(401)
  })

  it('rejects an expired JWT', async () => {
    await registerUser(app, 'exp@example.com')
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'exp@example.com' } })
    const expired = jwt.sign({ sub: user.id, exp: Math.floor(Date.now() / 1000) - 10 }, TEST_ENV.JWT_SECRET)
    const res = await request(app).get(`${base}/me`).set('Cookie', `narra_session=${expired}`)
    expect(res.status).toBe(401)
    expect(res.body.error.message).toBe('Session expired or invalid')
  })

  it('rejects a JWT signed with a different secret', async () => {
    await registerUser(app, 'forge@example.com')
    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'forge@example.com' } })
    const forged = jwt.sign({ sub: user.id }, 'some-other-secret-0123456789')
    const res = await request(app).get(`${base}/me`).set('Cookie', `narra_session=${forged}`)
    expect(res.status).toBe(401)
  })
})

describe('isolation between users', () => {
  it('each user only sees their own workspace on /me', async () => {
    await registerUser(app, 'alice@example.com', 'Alice')
    await registerUser(app, 'bob@example.com', 'Bob')
    const alice = await loginAgent(app, 'alice@example.com')
    const bob = await loginAgent(app, 'bob@example.com')

    const a = await alice.get(`${base}/me`)
    const b = await bob.get(`${base}/me`)
    expect(a.body.data.workspace.id).not.toBe(b.body.data.workspace.id)
    expect(b.body.data.workspace.name).toBe("Bob's workspace")
  })
})

describe('rate limiting', () => {
  it('returns 429 with the error envelope after the configured attempts', async () => {
    const limited = createApp(TEST_ENV, { authRateLimit: { windowMs: 60_000, limit: 3 } })
    for (let i = 0; i < 3; i++) {
      await request(limited).post(`${base}/login`).send({ email: 'x@example.com', password: 'wrong-password' })
    }
    const res = await request(limited).post(`${base}/login`).send({ email: 'x@example.com', password: 'wrong-password' })
    expect(res.status).toBe(429)
    expect(res.body).toEqual({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many requests, please try again later', details: [] },
    })
  })
})
