import {
  AIProviderError,
  type GenerateStructuredRequest,
  type GenerateTextRequest,
  type GenerateTextResponse,
  type LLMProvider,
} from './provider.interface.js'

export interface CompatibleProviderOptions {
  name: string
  baseUrl: string
  apiKey: string
  model: string
  temperature: number
  maxTokens: number
  timeoutMs: number
  fetchImpl?: typeof fetch
}

// Speaks the OpenAI chat-completions wire format. Covers OpenAI, OpenRouter, Ollama and LM Studio via AI_BASE_URL.
export class CompatibleProvider implements LLMProvider {
  readonly name: string
  private readonly fetchImpl: typeof fetch

  constructor(private readonly options: CompatibleProviderOptions) {
    this.name = options.name
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async generateText(request: GenerateTextRequest): Promise<GenerateTextResponse> {
    const { content, model } = await this.chat(request, undefined)
    return { text: content, model, provider: this.name }
  }

  async generateStructured(request: GenerateStructuredRequest) {
    const schemaName = 'narra_output'
    const { content, model } = await this.chat(request, {
      type: 'json_schema',
      json_schema: { name: schemaName, schema: request.schema, strict: true },
    })
    let data: unknown
    try {
      data = JSON.parse(content)
    } catch {
      throw new AIProviderError('AI_INVALID_RESPONSE', 'Provider returned non-JSON output', true)
    }
    return { data, model, provider: this.name }
  }

  private async chat(request: GenerateTextRequest, responseFormat: object | undefined) {
    const model = request.model ?? this.options.model
    const base = this.options.baseUrl.replace(/\/+$/, '')
    const signal = AbortSignal.timeout(this.options.timeoutMs)

    let res: Response
    try {
      res = await this.fetchImpl(`${base}/chat/completions`, {
        method: 'POST',
        signal,
        headers: {
          'content-type': 'application/json',
          ...(this.options.apiKey ? { authorization: `Bearer ${this.options.apiKey}` } : {}),
        },
        body: JSON.stringify({
          model,
          temperature: request.temperature ?? this.options.temperature,
          max_tokens: request.maxTokens ?? this.options.maxTokens,
          messages: [{ role: 'system', content: request.systemPrompt }, ...request.messages],
          ...(responseFormat ? { response_format: responseFormat } : {}),
        }),
      })
    } catch (err) {
      if (signal.aborted) throw new AIProviderError('AI_TIMEOUT', 'AI provider timed out', true)
      throw new AIProviderError('AI_UNAVAILABLE', 'AI provider is unreachable', true)
    }

    if (!res.ok) throw mapHttpError(res.status)

    const body = (await res.json().catch(() => null)) as {
      choices?: { message?: { content?: string | null } }[]
    } | null
    const content = body?.choices?.[0]?.message?.content
    if (typeof content !== 'string' || content.length === 0) {
      throw new AIProviderError('AI_INVALID_RESPONSE', 'Provider returned an empty response', true)
    }
    return { content, model }
  }
}

// Provider error bodies can echo the key or prompt, so only the status is surfaced.
function mapHttpError(status: number): AIProviderError {
  if (status === 401 || status === 403) return new AIProviderError('AI_AUTH_FAILED', 'AI provider rejected the API key', false)
  if (status === 404) return new AIProviderError('AI_MODEL_UNAVAILABLE', 'AI model is not available', false)
  if (status === 429) return new AIProviderError('AI_RATE_LIMITED', 'AI provider rate limit exceeded', true)
  if (status === 408 || status === 504) return new AIProviderError('AI_TIMEOUT', 'AI provider timed out', true)
  return new AIProviderError('AI_UNAVAILABLE', `AI provider returned HTTP ${status}`, status >= 500)
}
