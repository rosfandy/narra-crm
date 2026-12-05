import { apiFetch } from '@/lib/api'

// API activity shape (narra-api activities.service activitySelect).
export interface Activity {
  id: string
  entityType: 'company' | 'contact' | 'deal' | 'task' | 'note'
  entityId: string
  activityType: string
  description: string
  actorId: string
  createdAt: string
}

export function getRecentActivities() {
  return apiFetch<Activity[]>('/activities?limit=50')
}
