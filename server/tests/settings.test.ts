import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/settings'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  return loginAgent(app, email)
}

describe('settings profile', () => {
  it('updating the name changes updatedAt', async () => {
    const agent = await setup('profile@example.com')
    const before = (await agent.get(`${base}/profile`)).body.data.updatedAt as string

    await new Promise((r) => setTimeout(r, 10))
    const res = await agent.patch(`${base}/profile`).send({ name: 'Renamed' })
    expect(res.status).toBe(200)
    expect(res.body.data.name).toBe('Renamed')
    expect(new Date(res.body.data.updatedAt).getTime()).toBeGreaterThan(new Date(before).getTime())
  })

  it('returns 422 when the email is changed to a different address', async () => {
    const agent = await setup('fixed@example.com')
    const res = await agent.patch(`${base}/profile`).send({ email: 'other@example.com' })
    expect(res.status).toBe(422)
    expect(res.body.error.message).toMatch(/email/i)

    const user = await prisma.user.findUniqueOrThrow({ where: { email: 'fixed@example.com' } })
    expect(user.email).toBe('fixed@example.com')
  })

  it('accepts the current email unchanged', async () => {
    const agent = await setup('same@example.com')
    const res = await agent.patch(`${base}/profile`).send({ email: 'same@example.com', name: 'Same' })
    expect(res.status).toBe(200)
  })

  it('does not expose the password hash', async () => {
    const agent = await setup('nohash@example.com')
    const res = await agent.get(`${base}/profile`)
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|password_hash/)
  })
})

describe('settings preferences', () => {
  it('merges keys instead of replacing the whole object', async () => {
    const agent = await setup('prefs@example.com')
    await agent.patch(`${base}/preferences`).send({ theme: 'dark', density: 'compact' })

    const res = await agent.patch(`${base}/preferences`).send({ theme: 'light' })
    expect(res.body.data).toEqual({ theme: 'light', density: 'compact' })
  })

  it('removes a key when it is patched with null', async () => {
    const agent = await setup('nullkey@example.com')
    await agent.patch(`${base}/preferences`).send({ theme: 'dark', density: 'compact' })

    const res = await agent.patch(`${base}/preferences`).send({ density: null })
    expect(res.body.data).toEqual({ theme: 'dark' })
  })

  it('does not change another user preferences', async () => {
    const mine = await setup('prefs-a@example.com')
    const theirs = await setup('prefs-b@example.com')
    await theirs.patch(`${base}/preferences`).send({ theme: 'dark' })

    await mine.patch(`${base}/preferences`).send({ theme: 'light' })
    const other = await theirs.get(`${base}/profile`)
    expect(other.body.data.preferences).toEqual({ theme: 'dark' })
  })

  it('returns an empty object before any preference is saved', async () => {
    const agent = await setup('prefs-empty@example.com')
    const res = await agent.get(`${base}/preferences`)
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({})
  })

  it('returns the saved preferences', async () => {
    const agent = await setup('prefs-get@example.com')
    await agent.patch(`${base}/preferences`).send({ theme: 'dark', density: 'compact' })

    const res = await agent.get(`${base}/preferences`)
    expect(res.status).toBe(200)
    expect(res.body.data).toEqual({ theme: 'dark', density: 'compact' })
  })

  it('requires authentication to read preferences', async () => {
    const res = await request(app).get(`${base}/preferences`)
    expect(res.status).toBe(401)
  })
})
