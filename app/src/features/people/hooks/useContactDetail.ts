import { useQuery } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api'

export interface ContactDeal {
  id: string
  name: string
  value: string
  currency: string
  pipelineStage: { name: string }
}

export interface ContactTask {
  id: string
  title: string
  dueDate: string | null
  priority: 'low' | 'medium' | 'high'
  status: 'pending' | 'in_progress' | 'completed'
}

export interface ContactActivity {
  id: string
  activityType: string
  description: string
  createdAt: string
}

// Related records for Contact Detail. Each section loads on its own so one failure does not blank the page.
export function useContactDeals(contactId: string) {
  return useQuery({
    queryKey: ['people', 'detail', contactId, 'deals'],
    queryFn: () => apiFetch<ContactDeal[]>(`/contacts/${contactId}/deals?limit=100`),
    enabled: Boolean(contactId),
  })
}

export function useContactTasks(contactId: string) {
  return useQuery({
    queryKey: ['people', 'detail', contactId, 'tasks'],
    queryFn: () => apiFetch<ContactTask[]>(`/contacts/${contactId}/tasks?limit=100`),
    enabled: Boolean(contactId),
  })
}

export function useContactActivities(contactId: string) {
  return useQuery({
    queryKey: ['people', 'detail', contactId, 'activities'],
    queryFn: () => apiFetch<ContactActivity[]>(`/contacts/${contactId}/activities?limit=50`),
    enabled: Boolean(contactId),
  })
}
