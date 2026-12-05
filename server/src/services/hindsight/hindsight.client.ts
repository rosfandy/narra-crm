import { z } from 'zod'

export type HindsightErrorCode =
  | 'HINDSIGHT_NOT_CONFIGURED'
  | 'HINDSIGHT_UNAVAILABLE'
  | 'HINDSIGHT_AUTH_FAILED'
  | 'HINDSIGHT_TIMEOUT'
  | 'HINDSIGHT_INVALID_REQUEST'
  | 'HINDSIGHT_REQUEST_FAILED'

// Hindsight failures are normalized here so routes never see raw HTTP or fetch errors.
export class HindsightError extends Error {
  constructor(
    public readonly code: HindsightErrorCode,
    message: string,
    public readonly retryable: boolean,
  ) {
    super(message)
    this.name = 'HindsightError'
  }
}

// Wire shapes follow Hindsight v1.3.0 (snake_case). Only the fields Narra uses are typed.
export interface HindsightMemoryItem {
  content: string
  context?: string
  document_id?: string
  timestamp?: string
  metadata?: Record<string, string>
}

export interface HindsightRetainBody {
  items: HindsightMemoryItem[]
  async: false
}

export interface HindsightRecallBody {
  query: string
  budget: 'low' | 'mid' | 'high'
}

export interface HindsightReflectBody {
  query: string
  budget: 'low' | 'mid' | 'high'
}

// Responses come from another service, so they are validated before the service uses them.
const retainResponse = z.object({ success: z.boolean() })
const recallResponse = z.object({
  results: z.array(
    z.object({
      id: z.string(),
      text: z.string(),
      type: z.string().nullish(),
      context: z.string().nullish(),
      document_id: z.string().nullish(),
    }),
  ),
})
const reflectResponse = z.object({ text: z.string() })

export interface HindsightClientOptions {
  baseUrl: string
  apiKey?: string
  timeoutMs: number
  fetchImpl?: typeof fetch
}

export class HindsightClient {
  private readonly fetchImpl: typeof fetch

  constructor(private readonly options: HindsightClientOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch
  }

  async health() {
    await this.request('GET', '/health/ready')
  }

  async retain(bankId: string, body: HindsightRetainBody) {
    const data = await this.request('POST', `${bankPath(bankId)}/memories`, body)
    return parse(retainResponse, data)
  }

  async recall(bankId: string, body: HindsightRecallBody) {
    const data = await this.request('POST', `${bankPath(bankId)}/memories/recall`, body)
    return parse(recallResponse, data)
  }

  async reflect(bankId: string, body: HindsightReflectBody) {
    const data = await this.request('POST', `${bankPath(bankId)}/reflect`, body)
    return parse(reflectResponse, data)
  }

  private async request(method: 'GET' | 'POST', path: string, body?: unknown): Promise<unknown> {
    const signal = AbortSignal.timeout(this.options.timeoutMs)
    const baseUrl = this.options.baseUrl.replace(/\/+$/, '')

    let res: Response
    try {
      res = await this.fetchImpl(`${baseUrl}${path}`, {
        method,
        signal,
        headers: {
          'content-type': 'application/json',
          ...(this.options.apiKey ? { authorization: `Bearer ${this.options.apiKey}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      if (signal.aborted) throw new HindsightError('HINDSIGHT_TIMEOUT', 'Hindsight request timed out', true)
      throw new HindsightError('HINDSIGHT_UNAVAILABLE', 'Hindsight is unreachable', true)
    }

    if (res.status === 401 || res.status === 403) {
      throw new HindsightError('HINDSIGHT_AUTH_FAILED', 'Hindsight rejected the API key', false)
    }
    if (res.status === 400 || res.status === 422) {
      throw new HindsightError('HINDSIGHT_INVALID_REQUEST', `Hindsight rejected the request (HTTP ${res.status})`, false)
    }
    if (!res.ok) {
      throw new HindsightError('HINDSIGHT_REQUEST_FAILED', `Hindsight returned HTTP ${res.status}`, res.status >= 500)
    }

    return res.json().catch(() => {
      throw new HindsightError('HINDSIGHT_REQUEST_FAILED', 'Hindsight returned a non-JSON response', true)
    })
  }
}

// The bank id is the memory scope string, so it must be URL-encoded to stay one path segment.
function bankPath(bankId: string) {
  return `/v1/default/banks/${encodeURIComponent(bankId)}`
}

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    throw new HindsightError('HINDSIGHT_REQUEST_FAILED', 'Hindsight returned an unexpected response', true)
  }
  return result.data
}

// Returns null when HINDSIGHT_API_URL is unset. The CRM then runs without memory features.
export function createHindsightClient(
  env: { HINDSIGHT_API_URL?: string; HINDSIGHT_API_KEY?: string; HINDSIGHT_TIMEOUT: number },
  fetchImpl?: typeof fetch,
): HindsightClient | null {
  if (!env.HINDSIGHT_API_URL) return null
  return new HindsightClient({
    baseUrl: env.HINDSIGHT_API_URL,
    apiKey: env.HINDSIGHT_API_KEY,
    timeoutMs: env.HINDSIGHT_TIMEOUT,
    fetchImpl,
  })
}
