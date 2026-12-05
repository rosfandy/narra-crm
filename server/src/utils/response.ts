export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export const ok = <T>(data: T, meta: PaginationMeta | null = null) => ({ success: true as const, data, meta })

export const fail = (code: string, message: string, details: unknown[] = []) => ({
  success: false as const,
  error: { code, message, details },
})
