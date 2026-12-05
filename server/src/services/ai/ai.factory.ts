import type { Env } from '../../config/env.js'
import { CompatibleProvider } from './providers/compatible.provider.js'
import { FakeProvider } from './providers/fake.provider.js'
import { AIProviderError, type LLMProvider } from './providers/provider.interface.js'

export interface AIConfig {
  provider: string
  model: string | undefined
  apiKey: string | undefined
  baseUrl: string | undefined
  temperature: number
  maxTokens: number
  timeoutMs: number
}

export function aiConfigFromEnv(env: Env): AIConfig {
  return {
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL,
    apiKey: env.AI_API_KEY,
    baseUrl: env.AI_BASE_URL,
    temperature: env.AI_TEMPERATURE,
    maxTokens: env.AI_MAX_TOKENS,
    timeoutMs: env.AI_TIMEOUT,
  }
}

// Returns the provider for the active config. Throws AI_NOT_CONFIGURED when a real provider lacks what it needs.
export function createProvider(config: AIConfig, fake = new FakeProvider()): LLMProvider {
  if (config.provider === 'fake') return fake

  if (!config.model) throw new AIProviderError('AI_NOT_CONFIGURED', 'AI_MODEL is not set', false)
  if (!config.baseUrl) throw new AIProviderError('AI_NOT_CONFIGURED', 'AI_BASE_URL is not set', false)

  return new CompatibleProvider({
    name: config.provider,
    baseUrl: config.baseUrl,
    apiKey: config.apiKey ?? '',
    model: config.model,
    temperature: config.temperature,
    maxTokens: config.maxTokens,
    timeoutMs: config.timeoutMs,
  })
}
