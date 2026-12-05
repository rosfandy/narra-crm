import { apiFetch } from '@/lib/api'

// API member shape (narra-api workspace.service listMembers).
export interface Member {
  id: string
  name: string
  email: string
  role: 'owner' | 'admin' | 'member'
  joinedAt: string
}

export function getMembers() {
  return apiFetch<Member[]>('/workspace/members')
}
