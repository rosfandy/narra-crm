import { apiFetch } from '@/lib/api'

// GET /settings/profile (narra-api settings.service profileSelect).
export interface Profile {
  id: string
  name: string
  email: string
  avatarUrl: string | null
  preferences: Record<string, unknown> | null
  updatedAt: string
}

export interface ProfileInput {
  name?: string
  email?: string
  avatarUrl?: string | null
}

// Preferences are a free JSON object; PATCH shallow-merges keys and null removes one.
export type Preferences = Record<string, unknown>

export function getProfile() {
  return apiFetch<Profile>('/settings/profile')
}

export function updateProfile(input: ProfileInput) {
  return apiFetch<Profile>('/settings/profile', { method: 'PATCH', body: JSON.stringify(input) })
}

export function getPreferences() {
  return apiFetch<Preferences>('/settings/preferences')
}

export function updatePreferences(patch: Preferences) {
  return apiFetch<Preferences>('/settings/preferences', { method: 'PATCH', body: JSON.stringify(patch) })
}
