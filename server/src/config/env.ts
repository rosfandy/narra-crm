import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().min(1),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),

  // LLM provider settings. Empty strings from .env files count as unset.
  AI_PROVIDER: z.enum(['openai', 'openai-compatible', 'fake']).default('openai-compatible'),
  AI_MODEL: z.string().optional().transform((v) => v || undefined),
  AI_API_KEY: z.string().optional().transform((v) => v || undefined),
  AI_BASE_URL: z.string().url().optional().or(z.literal('')).transform((v) => v || undefined),
  AI_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.3),
  AI_MAX_TOKENS: z.coerce.number().int().positive().default(4096),
  AI_TIMEOUT: z.coerce.number().int().positive().default(60000),

  // Hindsight is optional. When HINDSIGHT_API_URL is unset, memory features report unavailable.
  HINDSIGHT_API_URL: z.string().url().optional().or(z.literal('')).transform((v) => v || undefined),
  HINDSIGHT_API_KEY: z.string().optional().transform((v) => v || undefined),
  // Retain runs LLM fact extraction on Hindsight's side, so the default is generous.
  HINDSIGHT_TIMEOUT: z.coerce.number().int().positive().default(60000),
})

export type Env = z.infer<typeof schema>

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source)
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Invalid environment configuration: ${details}`)
  }
  return parsed.data
}
