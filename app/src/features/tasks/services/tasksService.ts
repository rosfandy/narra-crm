import { apiFetch } from '@/lib/api'

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'pending' | 'in_progress' | 'completed'

// API task shape (narra-api tasks.service taskSelect).
export interface Task {
  id: string
  title: string
  description: string | null
  dueDate: string | null
  priority: TaskPriority
  status: TaskStatus
  completedAt: string | null
  contactId: string | null
  dealId: string | null
}

// Fields the API accepts on create and update.
export interface TaskInput {
  title: string
  description?: string | null
  dueDate?: string | null
  priority?: TaskPriority
  status?: TaskStatus
  contactId?: string | null
  dealId?: string | null
}

export interface TaskFilters {
  status?: TaskStatus
  priority?: TaskPriority
}

export function getTasks(filters: TaskFilters) {
  const params = new URLSearchParams({ limit: '100', sortOrder: 'asc' })
  if (filters.status) params.set('status', filters.status)
  if (filters.priority) params.set('priority', filters.priority)
  return apiFetch<Task[]>(`/tasks?${params}`)
}

export function createTask(input: TaskInput) {
  return apiFetch<Task>('/tasks', { method: 'POST', body: JSON.stringify(input) })
}

// Status is not sent here: the checkbox owns pending/completed through complete and reopen.
export function updateTask(id: string, input: Omit<TaskInput, 'status'>) {
  return apiFetch<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export function deleteTask(id: string) {
  return apiFetch<void>(`/tasks/${id}`, { method: 'DELETE' })
}

export function completeTask(id: string) {
  return apiFetch<Task>(`/tasks/${id}/complete`, { method: 'PATCH' })
}

export function reopenTask(id: string) {
  return apiFetch<Task>(`/tasks/${id}/reopen`, { method: 'PATCH' })
}
