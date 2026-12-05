import { apiFetch } from '@/lib/api'

// Shapes from narra-api ai-orchestrator.service and customer-analysis.schema.
export interface CustomerAnalysis {
  summary: string
  needs: string[]
  painPoints: string[]
  buyingSignals: string[]
  concerns: string[]
  recommendedNextAction: string
}

export interface Analysis {
  id: string
  contactId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  result: CustomerAnalysis | null
  errorMessage: string | null
  provider: string | null
  modelName: string | null
  createdAt: string
  completedAt: string | null
}

export function analyzeContact(contactId: string) {
  return apiFetch<Analysis>(`/ai/contacts/${contactId}/analyze`, { method: 'POST' })
}

export interface FollowUp {
  message: string
  angle: string
  nextAction: string
}

export function generateFollowUp(contactId: string) {
  return apiFetch<FollowUp>(`/ai/contacts/${contactId}/follow-up`, { method: 'POST' })
}

export function listAnalyses(contactId: string) {
  return apiFetch<Analysis[]>(`/ai/contacts/${contactId}/analyses`)
}
