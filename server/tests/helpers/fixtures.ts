import request from 'supertest'
import { createApp, type AppOptions } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'

export const TEST_ENV = {
  NODE_ENV: 'test',
  CORS_ORIGIN: 'http://localhost:5173',
  JWT_SECRET: 'test-secret-0123456789abcdef',
}

// High limit by default so repeated registrations across tests do not hit the limiter.
export function createTestApp(options: AppOptions = { authRateLimit: { windowMs: 60_000, limit: 10_000 } }) {
  return createApp(TEST_ENV, options)
}

export async function resetDatabase() {
  if (!process.env.DATABASE_URL?.includes('narra_test')) {
    throw new Error('Refusing to reset a database that is not narra_test')
  }
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE messages, conversations, ai_insights, ai_analyses, ai_operations, customer_memory_refs, activities, notes, tasks, deals, pipeline_stages, contacts, companies, workspace_members, workspaces, users RESTART IDENTITY CASCADE',
  )
}

export const PASSWORD = 'password123'

export async function registerUser(app: ReturnType<typeof createTestApp>, email: string, name = 'Test User') {
  return request(app).post('/api/v1/auth/register').send({ name, email, password: PASSWORD })
}

// request.agent keeps cookies between calls, like a browser would.
export async function loginAgent(app: ReturnType<typeof createTestApp>, email: string) {
  const agent = request.agent(app)
  await agent.post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200)
  return agent
}
