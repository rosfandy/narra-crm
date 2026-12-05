import { apiFetch } from '@/lib/api'

// Shapes from narra-api memory.service and hindsight.client.
export interface MemoryStatus {
  configured: boolean
  status: 'not_configured' | 'connected' | 'unavailable'
  code?: string
}

export interface MemoryRef {
  id: string
  sourceNoteId: string | null
  status: 'pending' | 'retained' | 'failed'
  hindsightBankId: string | null
  createdAt: string
  updatedAt: string
}

export interface RecallResult {
  id: string
  text: string
  type: string | null
  context: string | null
  documentId: string | null
}

export interface RecallResponse {
  found: boolean
  results: RecallResult[]
}

export function getMemoryStatus() {
  return apiFetch<MemoryStatus>('/memory/status')
}

export function getMemoryHistory(contactId: string) {
  return apiFetch<MemoryRef[]>(`/memory/contacts/${contactId}/history`)
}

export function retainNote(contactId: string, noteId: string) {
  return apiFetch<MemoryRef>(`/memory/contacts/${contactId}/retain`, { method: 'POST', body: JSON.stringify({ noteId }) })
}

export function recallMemory(contactId: string, query: string) {
  return apiFetch<RecallResponse>(`/memory/contacts/${contactId}/recall`, { method: 'POST', body: JSON.stringify({ query }) })
}

export function reflectMemory(contactId: string, query: string) {
  return apiFetch<{ text: string }>(`/memory/contacts/${contactId}/reflect`, { method: 'POST', body: JSON.stringify({ query }) })
}
