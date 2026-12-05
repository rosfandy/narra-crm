import { apiFetch } from '@/lib/api'

// Shapes from narra-api dashboard.service.
export interface Overview {
  contacts: number
  companies: number
  openDeals: { count: number; value: number }
  wonValue: number
  overdueTasks: number
}

export interface PipelineStage {
  id: string
  name: string
  position: number
  isWon: boolean
  isLost: boolean
  count: number
  value: number
}

export interface UpcomingTask {
  id: string
  title: string
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in_progress' | 'completed'
}

export function getOverview() {
  return apiFetch<Overview>('/dashboard/overview')
}

export function getPipeline() {
  return apiFetch<PipelineStage[]>('/dashboard/pipeline')
}

export function getUpcomingTasks() {
  return apiFetch<UpcomingTask[]>('/dashboard/tasks')
}
