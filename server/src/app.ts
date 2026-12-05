import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import type { Env } from './config/env.js'
import { createAuthRouter } from './modules/auth/auth.routes.js'
import { createWorkspaceRouter } from './modules/workspace/workspace.routes.js'
import { createCompaniesRouter } from './modules/companies/companies.routes.js'
import { createPipelineRouter } from './modules/pipeline/pipeline.routes.js'
import { createDealsRouter } from './modules/deals/deals.routes.js'
import { createContactsRouter } from './modules/contacts/contacts.routes.js'
import { createTasksRouter } from './modules/tasks/tasks.routes.js'
import { createActivitiesRouter } from './modules/activities/activities.routes.js'
import { createDashboardRouter } from './modules/dashboard/dashboard.routes.js'
import { createSettingsRouter } from './modules/settings/settings.routes.js'
import { createAiRouter } from './modules/ai/ai.routes.js'
import { createAssistantRouter } from './modules/assistant/assistant.routes.js'
import { aiConfigFromEnv, createProvider } from './services/ai/ai.factory.js'
import { FakeProvider } from './services/ai/providers/fake.provider.js'
import { createHindsightClient, type HindsightClient } from './services/hindsight/hindsight.client.js'
import { createMemoryService } from './services/hindsight/memory.service.js'
import { createMemoryRouter } from './modules/memory/memory.routes.js'
import { createInsightsRouter } from './modules/insights/insights.routes.js'
import { errorHandler, notFoundHandler } from './middleware/error.middleware.js'
import { createRateLimiter, type RateLimitOptions } from './middleware/rate-limit.middleware.js'
import { ok } from './utils/response.js'

export interface AppOptions {
  // Auth endpoints: 20 attempts per 15 minutes per IP by default.
  authRateLimit?: RateLimitOptions
  // Tests pass a FakeProvider here; production builds the provider from env.
  fakeProvider?: FakeProvider
  // Tests pass a mock client here; production builds it from HINDSIGHT_* env vars.
  hindsightClient?: HindsightClient | null
}

// Builds the Express app without listening, so tests can drive it with Supertest.
export function createApp(
  env: Pick<Env, 'CORS_ORIGIN' | 'JWT_SECRET'> & Partial<Env>,
  options: AppOptions = {},
) {
  const app = express()
  const aiConfig = aiConfigFromEnv({
    AI_PROVIDER: 'openai-compatible',
    AI_TEMPERATURE: 0.3,
    AI_MAX_TOKENS: 4096,
    AI_TIMEOUT: 60000,
    ...env,
  } as Env)
  const fake = options.fakeProvider ?? new FakeProvider()
  const memory = createMemoryService(
    options.hindsightClient !== undefined
      ? options.hindsightClient
      : createHindsightClient({
          HINDSIGHT_API_URL: env.HINDSIGHT_API_URL,
          HINDSIGHT_API_KEY: env.HINDSIGHT_API_KEY,
          HINDSIGHT_TIMEOUT: env.HINDSIGHT_TIMEOUT ?? 60000,
        }),
  )
  const secureCookie = env.NODE_ENV === 'production'
  const authLimiter = createRateLimiter(options.authRateLimit ?? { windowMs: 15 * 60 * 1000, limit: 20 })

  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }))
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  const api = express.Router()
  api.get('/health', (_req, res) => {
    res.json(ok({ status: 'up' }))
  })
  api.use('/auth', createAuthRouter({ jwtSecret: env.JWT_SECRET, secureCookie, authLimiter }))
  api.use('/workspace', createWorkspaceRouter(env.JWT_SECRET))
  api.use('/companies', createCompaniesRouter(env.JWT_SECRET))
  api.use('/pipeline', createPipelineRouter(env.JWT_SECRET))
  api.use('/deals', createDealsRouter(env.JWT_SECRET))
  api.use('/contacts', createContactsRouter(env.JWT_SECRET))
  api.use('/tasks', createTasksRouter(env.JWT_SECRET))
  api.use('/activities', createActivitiesRouter(env.JWT_SECRET))
  api.use('/dashboard', createDashboardRouter(env.JWT_SECRET))
  api.use('/settings', createSettingsRouter(env.JWT_SECRET))
  api.use(
    '/assistant',
    createAssistantRouter({
      jwtSecret: env.JWT_SECRET,
      getProvider: () => createProvider(aiConfig, fake),
      temperature: aiConfig.temperature,
      maxTokens: aiConfig.maxTokens,
    }),
  )
  api.use('/memory', createMemoryRouter({ jwtSecret: env.JWT_SECRET, memory }))
  api.use(
    '/insights',
    createInsightsRouter({
      jwtSecret: env.JWT_SECRET,
      getProvider: () => createProvider(aiConfig, fake),
      maxTokens: aiConfig.maxTokens,
      temperature: aiConfig.temperature,
    }),
  )
  api.use(
    '/ai',
    createAiRouter({
      jwtSecret: env.JWT_SECRET,
      getProvider: () => createProvider(aiConfig, fake),
      config: {
        provider: aiConfig.provider,
        model: aiConfig.model,
        baseUrl: aiConfig.baseUrl,
        temperature: aiConfig.temperature,
        maxTokens: aiConfig.maxTokens,
        hasApiKey: Boolean(aiConfig.apiKey),
      },
      memory,
    }),
  )

  app.use('/api/v1', api)
  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
