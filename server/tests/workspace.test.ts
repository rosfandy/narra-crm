import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { prisma } from '../src/config/database.js'
import { signSessionToken } from '../src/modules/auth/auth.service.js'
import { TEST_ENV, createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/workspace'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('workspace', () => {
  it('requires authentication', async () => {
    const res = await request(app).get(base)
    expect(res.status).toBe(401)
  })

  it('returns the caller workspace only', async () => {
    await registerUser(app, 'owner1@example.com', 'Owner One')
    await registerUser(app, 'owner2@example.com', 'Owner Two')
    const first = await loginAgent(app, 'owner1@example.com')
    const second = await loginAgent(app, 'owner2@example.com')

    const a = await first.get(base)
    const b = await second.get(base)
    expect(a.status).toBe(200)
    expect(a.body.data.name).toBe("Owner One's workspace")
    expect(b.body.data.id).not.toBe(a.body.data.id)
  })

  it('lets the owner rename the workspace', async () => {
    await registerUser(app, 'rename@example.com')
    const agent = await loginAgent(app, 'rename@example.com')
    const res = await agent.patch(base).send({ name: 'Acme Co' })
    expect(res.status).toBe(200)
    expect(res.body.data.name).toBe('Acme Co')
  })

  it('returns 422 for an empty name', async () => {
    await registerUser(app, 'empty@example.com')
    const agent = await loginAgent(app, 'empty@example.com')
    const res = await agent.patch(base).send({ name: '   ' })
    expect(res.status).toBe(422)
  })

  it('forbids a member from renaming the workspace', async () => {
    await registerUser(app, 'boss@example.com')
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'boss@example.com' } })
    const workspace = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: owner.id } })
    const originalName = (await prisma.workspace.findUniqueOrThrow({ where: { id: workspace.workspaceId } })).name

    const member = await prisma.user.create({
      data: { name: 'Member', email: 'member@example.com', passwordHash: 'x' },
    })
    await prisma.workspaceMember.create({
      data: { workspaceId: workspace.workspaceId, userId: member.id, role: 'member' },
    })

    // The seeded member has no usable password, so mint the session token directly.
    const token = signSessionToken(member.id, TEST_ENV.JWT_SECRET)

    const res = await request(app).patch(base).set('Cookie', `narra_session=${token}`).send({ name: 'Hijacked' })
    expect(res.status).toBe(403)
    expect(res.body.error.code).toBe('FORBIDDEN')

    const unchanged = await prisma.workspace.findUniqueOrThrow({ where: { id: workspace.workspaceId } })
    expect(unchanged.name).toBe(originalName)
  })

  it('lists members of the caller workspace without password hashes', async () => {
    await registerUser(app, 'list@example.com', 'Lister')
    const agent = await loginAgent(app, 'list@example.com')
    const res = await agent.get(`${base}/members`)
    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(1)
    expect(res.body.data[0]).toMatchObject({ email: 'list@example.com', role: 'owner' })
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|password_hash/)
  })
})
