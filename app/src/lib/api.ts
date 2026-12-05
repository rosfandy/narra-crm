// Talks to narra-api through the Vite proxy at /api. The session lives in an HTTP-only cookie, so every request sends credentials.
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: unknown[]

  constructor(status: number, code: string, message: string, details: unknown[] = []) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }
}

export interface PageMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiList<T> {
  items: T[]
  meta: PageMeta
}

async function request<T>(path: string, init: RequestInit = {}): Promise<{ data: T; meta: PageMeta | null }> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) }
  if (init.body !== undefined) headers['Content-Type'] = 'application/json'

  const res = await fetch(`/api/v1${path}`, { ...init, headers, credentials: 'include' })
  if (res.status === 204) return { data: undefined as T, meta: null }

  const body = await res.json().catch(() => null)
  if (!res.ok || !body?.success) {
    const err = body?.error
    throw new ApiError(res.status, err?.code ?? 'UNKNOWN', err?.message ?? 'Something went wrong.', err?.details ?? [])
  }
  return { data: body.data as T, meta: body.meta ?? null }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  return (await request<T>(path, init)).data
}

// For list endpoints: returns the rows and the pagination meta together.
export async function apiList<T>(path: string): Promise<ApiList<T>> {
  const { data, meta } = await request<T[]>(path)
  return { items: data, meta: meta ?? { page: 1, limit: data.length, total: data.length, totalPages: 1 } }
}
