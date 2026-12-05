import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/companies'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('companies', () => {
  it('creates a company and fetches it back', async () => {
    await registerUser(app, 'co1@example.com')
    const agent = await loginAgent(app, 'co1@example.com')

    const created = await agent.post(base).send({ name: 'Acme', industry: 'Software' })
    expect(created.status).toBe(201)

    const fetched = await agent.get(`${base}/${created.body.data.id}`)
    expect(fetched.status).toBe(200)
    expect(fetched.body.data).toMatchObject({ name: 'Acme', industry: 'Software' })
  })

  it('searches by name only within the caller workspace', async () => {
    await registerUser(app, 'search1@example.com')
    await registerUser(app, 'search2@example.com')
    const a = await loginAgent(app, 'search1@example.com')
    const b = await loginAgent(app, 'search2@example.com')

    await a.post(base).send({ name: 'Acme Corp' })
    await b.post(base).send({ name: 'Acme Rival' })

    const res = await a.get(`${base}?search=acme`)
    expect(res.status).toBe(200)
    expect(res.body.data.map((c: { name: string }) => c.name)).toEqual(['Acme Corp'])
  })

  it('keeps contacts when their company is deleted, with companyId set to null', async () => {
    await registerUser(app, 'del@example.com')
    const agent = await loginAgent(app, 'del@example.com')
    const company = await agent.post(base).send({ name: 'Doomed' })
    const companyId = company.body.data.id as string

    const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'del@example.com' } })
    const membership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: owner.id } })
    const contact = await prisma.contact.create({
      data: {
        workspace: { connect: { id: membership.workspaceId } },
        owner: { connect: { id: owner.id } },
        fullName: 'Kept Person',
        company: { connect: { id: companyId } },
      },
    })

    const res = await agent.delete(`${base}/${companyId}`)
    expect(res.status).toBe(204)

    const after = await prisma.contact.findUniqueOrThrow({ where: { id: contact.id } })
    expect(after.companyId).toBeNull()
  })

  it('returns 404 when patching a company from another workspace', async () => {
    await registerUser(app, 'x1@example.com')
    await registerUser(app, 'x2@example.com')
    const owner = await loginAgent(app, 'x1@example.com')
    const other = await loginAgent(app, 'x2@example.com')

    const company = await owner.post(base).send({ name: 'Private' })
    const res = await other.patch(`${base}/${company.body.data.id}`).send({ name: 'Hijacked' })
    expect(res.status).toBe(404)

    const unchanged = await owner.get(`${base}/${company.body.data.id}`)
    expect(unchanged.body.data.name).toBe('Private')
  })

  it('returns 422 when the name is missing', async () => {
    await registerUser(app, 'val@example.com')
    const agent = await loginAgent(app, 'val@example.com')
    const res = await agent.post(base).send({ industry: 'Software' })
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 422 for a non-UUID id', async () => {
    await registerUser(app, 'uuid@example.com')
    const agent = await loginAgent(app, 'uuid@example.com')
    const res = await agent.get(`${base}/not-a-uuid`)
    expect(res.status).toBe(422)
  })

  it('writes exactly one company_created activity in the same workspace', async () => {
    await registerUser(app, 'act@example.com')
    const agent = await loginAgent(app, 'act@example.com')
    const created = await agent.post(base).send({ name: 'Logged' })

    const activities = await prisma.activity.findMany({
      where: { entityType: 'company', entityId: created.body.data.id },
    })
    expect(activities).toHaveLength(1)
    expect(activities[0].activityType).toBe('company_created')

    const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'act@example.com' } })
    const membership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: owner.id } })
    expect(activities[0].workspaceId).toBe(membership.workspaceId)
  })
})
