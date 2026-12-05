import { apiFetch } from '@/lib/api'

export type InsightCategory = 'buying_signals' | 'customer_concerns' | 'sales_opportunities' | 'follow_up_recommendations'

export interface Insight {
  id: string
  contactId: string
  analysisId: string | null
  category: InsightCategory
  title: string
  description: string
  suggestedAction: string | null
  sourceReferences: { analysisId: string; contactId: string; noteIds: string[] } | null
  createdAt: string
  contact: { id: string; fullName: string }
}

export const INSIGHT_LABELS: Record<InsightCategory, string> = {
  buying_signals: 'Buying signals',
  customer_concerns: 'Customer concerns',
  sales_opportunities: 'Sales opportunities',
  follow_up_recommendations: 'Follow-up recommendations',
}

export function listInsights(category?: InsightCategory) {
  const qs = category ? `?category=${category}` : ''
  return apiFetch<Insight[]>(`/insights${qs}`)
}

export function deleteInsight(id: string) {
  return apiFetch<void>(`/insights/${id}`, { method: 'DELETE' })
}
