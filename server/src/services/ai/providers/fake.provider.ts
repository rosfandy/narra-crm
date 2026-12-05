import type { GenerateStructuredRequest, GenerateTextRequest, GenerateTextResponse, LLMProvider } from './provider.interface.js'
import { AIProviderError } from './provider.interface.js'

// Deterministic provider for tests and local runs without an API key. Set AI_PROVIDER=fake to use it.
// The fake returns a canned structured payload; tests can replace `structuredReply` to drive edge cases.
export class FakeProvider implements LLMProvider {
  readonly name = 'fake'
  structuredReply: unknown = null
  failWith: AIProviderError | null = null
  // Last request received, so tests can check what context the model was given.
  lastRequest: GenerateTextRequest | null = null

  async generateText(request: GenerateTextRequest): Promise<GenerateTextResponse> {
    this.lastRequest = request
    if (this.failWith) throw this.failWith
    return { text: `fake reply to: ${request.messages.at(-1)?.content ?? ''}`, model: 'fake-model', provider: this.name }
  }

  async generateStructured(request: GenerateStructuredRequest) {
    this.lastRequest = request
    if (this.failWith) throw this.failWith
    return { data: this.structuredReply, model: 'fake-model', provider: this.name }
  }
}
