import { apiFetch } from '@/lib/api'

// API deal shape from GET /deals/:id (narra-api deals.service getDeal).
export interface ApiDeal {
  id: string
  name: string
  description: string | null
  value: string
  currency: string
  expectedCloseDate: string | null
  contactId: string | null
  companyId: string | null
  ownerId: string
  pipelineStageId: string
  pipelineStage: { id: string; name: string; position: number; isWon: boolean; isLost: boolean }
  contact: { id: string; fullName: string; email: string | null } | null
  company: { id: string; name: string } | null
}

export interface ApiStage {
  id: string
  name: string
  position: number
  isWon: boolean
  isLost: boolean
}

// UI shape used by DealDetailPage. stages is the full ordered pipeline; stage is 1-based.
export interface Deal {
  id: string
  title: string
  description: string | null
  value: number
  currency: string
  closeDate: string | null
  contactId: string | null
  companyId: string | null
  pipelineStageId: string
  contactName: string | null
  companyName: string | null
  stageName: string
  stage: number
  stages: string[]
  isWon: boolean
  isLost: boolean
}

// UI row for DealsTable and PipelineBoard, from the list endpoint.
export interface DealRow {
  id: string
  title: string
  value: number
  currency: string
  closeDate: string | null
  stageId: string
  stageName: string
  isWon: boolean
  isLost: boolean
}

export function toDeal(d: ApiDeal, stages: ApiStage[]): Deal {
  const ordered = [...stages].sort((a, b) => a.position - b.position)
  const index = ordered.findIndex((s) => s.id === d.pipelineStageId)
  return {
    id: d.id,
    title: d.name,
    description: d.description,
    value: Number(d.value),
    currency: d.currency,
    closeDate: d.expectedCloseDate,
    contactId: d.contactId,
    companyId: d.companyId,
    pipelineStageId: d.pipelineStageId,
    contactName: d.contact?.fullName ?? null,
    companyName: d.company?.name ?? null,
    stageName: d.pipelineStage.name,
    stage: index + 1,
    stages: ordered.map((s) => s.name),
    isWon: d.pipelineStage.isWon,
    isLost: d.pipelineStage.isLost,
  }
}

export async function getDeal(id: string): Promise<Deal> {
  const [deal, stages] = await Promise.all([
    apiFetch<ApiDeal>(`/deals/${id}`),
    apiFetch<ApiStage[]>('/pipeline/stages'),
  ])
  return toDeal(deal, stages)
}

export async function getDeals(): Promise<DealRow[]> {
  const rows = await apiFetch<ApiDeal[]>('/deals?limit=100')
  return rows.map((d) => ({
    id: d.id,
    title: d.name,
    value: Number(d.value),
    currency: d.currency,
    closeDate: d.expectedCloseDate,
    stageId: d.pipelineStageId,
    stageName: d.pipelineStage.name,
    isWon: d.pipelineStage.isWon,
    isLost: d.pipelineStage.isLost,
  }))
}

export function getStages() {
  return apiFetch<ApiStage[]>('/pipeline/stages')
}

// id + name only, for pickers that attach a task to a deal.
export async function getDealOptions() {
  const rows = await apiFetch<ApiDeal[]>('/deals?limit=100')
  return rows.map((d) => ({ id: d.id, name: d.name }))
}

// Won and Lost are terminal: the API returns 409 when a deal leaves them.
export function changeDealStage(dealId: string, pipelineStageId: string) {
  return apiFetch<ApiDeal>(`/deals/${dealId}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ pipelineStageId }),
  })
}

// Fields the API accepts. pipelineStageId is required on create and rejected on update (stage moves go through /stage).
export interface DealInput {
  name: string
  description?: string | null
  value: number
  currency: string
  expectedCloseDate?: string | null
  pipelineStageId?: string
  contactId?: string | null
  companyId?: string | null
}

export interface DealActivity {
  id: string
  activityType: string
  description: string
  createdAt: string
}

export interface DealTask {
  id: string
  title: string
  dueDate: string | null
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in_progress' | 'completed'
}

export function createDeal(input: DealInput) {
  return apiFetch<ApiDeal>('/deals', { method: 'POST', body: JSON.stringify(input) })
}

// Never sends pipelineStageId: the update schema omits it, so stage changes stay on the board and detail stage control.
export function updateDeal(id: string, input: Omit<DealInput, 'pipelineStageId'>) {
  return apiFetch<ApiDeal>(`/deals/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export function deleteDeal(id: string) {
  return apiFetch<void>(`/deals/${id}`, { method: 'DELETE' })
}

export function getDealActivities(id: string) {
  return apiFetch<DealActivity[]>(`/deals/${id}/activities?limit=50`)
}

export function getDealTasks(id: string) {
  return apiFetch<DealTask[]>(`/tasks?dealId=${id}&limit=100`)
}
