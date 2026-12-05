import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { prisma } from '../src/config/database.js'
import { createTestApp, loginAgent, registerUser, resetDatabase } from './helpers/fixtures.js'

// Only the activity insert fails, and only for stage changes, so the rest of the setup still runs.
vi.mock('../src/services/activity-recorder.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/activity-recorder.js')>()
  return {
    ...actual,
    recordActivity: (tx: Parameters<typeof actual.recordActivity>[0], input: Parameters<typeof actual.recordActivity>[1]) => {
      if (input.activityType === 'deal_stage_changed') throw new Error('activity insert failed')
      return actual.recordActivity(tx, input)
    },
  }
})

const app = createTestApp()

beforeEach(async () => {
  await resetDatabase()
})

afterAll(async () => {
  await prisma.$disconnect()
})

describe('deal stage change atomicity', () => {
  it('keeps the old stage when the activity insert fails inside the same transaction', async () => {
    await registerUser(app, 'rollback@example.com')
    const agent = await loginAgent(app, 'rollback@example.com')
    const stages = (await agent.get('/api/v1/pipeline/stages')).body.data as Array<{ id: string }>
    const deal = await agent
      .post('/api/v1/deals')
      .send({ name: 'Atomic', pipelineStageId: stages[0].id })
    const id = deal.body.data.id as string

    const res = await agent.patch(`/api/v1/deals/${id}/stage`).send({ pipelineStageId: stages[1].id })
    expect(res.status).toBe(500)

    const after = await prisma.deal.findUniqueOrThrow({ where: { id } })
    expect(after.pipelineStageId).toBe(stages[0].id)
  })
})
