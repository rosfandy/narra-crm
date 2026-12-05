import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

const app = createTestApp()
const base = '/api/v1/pipeline/stages'

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

async function setup(email: string) {
  await registerUser(app, email)
  const agent = await loginAgent(app, email)
  const stages = (await agent.get(base)).body.data as Array<{ id: string; name: string }>
  return { agent, stages }
}

describe('pipeline stages', () => {
  it('has the six default stages after register, in PRD order', async () => {
    const { stages } = await setup('stages@example.com')
    expect(stages.map((s) => s.name)).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'])
  })

  it('reorders with the full id list and updates positions', async () => {
    const { agent, stages } = await setup('reorder@example.com')
    const reversed = [...stages].reverse().map((s) => s.id)

    const res = await agent.patch(`${base}/reorder`).send({ stageIds: reversed })
    expect(res.status).toBe(200)
    expect(res.body.data.map((s: { id: string }) => s.id)).toEqual(reversed)
  })

  it('returns 422 when the reorder list is missing a stage', async () => {
    const { agent, stages } = await setup('partial@example.com')
    const partial = stages.slice(1).map((s) => s.id)
    const res = await agent.patch(`${base}/reorder`).send({ stageIds: partial })
    expect(res.status).toBe(422)
  })

  it('returns 422 when the reorder list has a stage from another workspace', async () => {
    const { agent, stages } = await setup('mixed-a@example.com')
    const other = await setup('mixed-b@example.com')
    const ids = [...stages.slice(1).map((s) => s.id), other.stages[0].id]
    const res = await agent.patch(`${base}/reorder`).send({ stageIds: ids })
    expect(res.status).toBe(422)
  })

  it('returns 409 when deleting a stage that still has deals', async () => {
    const { agent, stages } = await setup('busy@example.com')
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: 'busy@example.com' } })
    const membership = await prisma.workspaceMember.findFirstOrThrow({ where: { userId: owner.id } })
    await prisma.deal.create({
      data: {
        workspace: { connect: { id: membership.workspaceId } },
        owner: { connect: { id: owner.id } },
        pipelineStage: { connect: { id: stages[0].id } },
        name: 'Blocking deal',
      },
    })

    const res = await agent.delete(`${base}/${stages[0].id}`)
    expect(res.status).toBe(409)
  })

  it('deletes an empty stage', async () => {
    const { agent, stages } = await setup('empty-stage@example.com')
    const res = await agent.delete(`${base}/${stages[0].id}`)
    expect(res.status).toBe(204)
  })
})
