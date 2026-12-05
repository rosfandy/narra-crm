import { apiFetch } from '@/lib/api'

export interface Session {
  id: string
  email: string
  name: string
  avatarUrl: string | null
  workspace: { id: string; name: string } | null
}

export function login(email: string, password: string) {
  return apiFetch<Omit<Session, 'workspace'>>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function register(name: string, email: string, password: string) {
  return apiFetch<Omit<Session, 'workspace'>>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })
}

export function logout() {
  return apiFetch<void>('/auth/logout', { method: 'POST' })
}

// Resolves to the signed-in user, or throws ApiError with status 401 when there is no session.
export function me() {
  return apiFetch<Session>('/auth/me')
}
