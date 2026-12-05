export interface AIMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface GenerateTextRequest {
  model?: string
  systemPrompt: string
  messages: AIMessage[]
  temperature?: number
  maxTokens?: number
}

export interface GenerateStructuredRequest extends GenerateTextRequest {
  // JSON Schema the provider should conform to. Output is still validated with Zod by the caller.
  schema: object
}

export interface GenerateTextResponse {
  text: string
  model: string
  provider: string
}

// Every provider throws AIProviderError so the orchestrator never sees vendor-specific errors.
export interface LLMProvider {
  readonly name: string
  generateText(request: GenerateTextRequest): Promise<GenerateTextResponse>
  generateStructured(request: GenerateStructuredRequest): Promise<{ data: unknown; model: string; provider: string }>
}

export type AIErrorCode =
  | 'AI_NOT_CONFIGURED'
  | 'AI_AUTH_FAILED'
  | 'AI_RATE_LIMITED'
  | 'AI_TIMEOUT'
  | 'AI_UNAVAILABLE'
  | 'AI_MODEL_UNAVAILABLE'
  | 'AI_INVALID_RESPONSE'

export class AIProviderError extends Error {
  constructor(
    public readonly code: AIErrorCode,
    message: string,
    public readonly retryable: boolean,
  ) {
    super(message)
    this.name = 'AIProviderError'
  }
}
