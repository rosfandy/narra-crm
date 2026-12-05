import { apiFetch } from '@/lib/api'

// GET /pipeline/stages (narra-api pipeline.service stageSelect).
export interface PipelineStage {
  id: string
  name: string
  position: number
  isWon: boolean
  isLost: boolean
}

export interface StageInput {
  name?: string
  isWon?: boolean
  isLost?: boolean
}

export function getStages() {
  return apiFetch<PipelineStage[]>('/pipeline/stages')
}

export function createStage(input: { name: string; isWon?: boolean; isLost?: boolean }) {
  return apiFetch<PipelineStage>('/pipeline/stages', { method: 'POST', body: JSON.stringify(input) })
}

export function updateStage(id: string, input: StageInput) {
  return apiFetch<PipelineStage>(`/pipeline/stages/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export function deleteStage(id: string) {
  return apiFetch<void>(`/pipeline/stages/${id}`, { method: 'DELETE' })
}

// The API requires every stage id exactly once; up/down sends the whole reordered set.
export function reorderStages(stageIds: string[]) {
  return apiFetch<PipelineStage[]>('/pipeline/stages/reorder', { method: 'PATCH', body: JSON.stringify({ stageIds }) })
}
