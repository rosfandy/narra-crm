import { apiFetch } from '@/lib/api'

// API note shape (narra-api notes.service noteSelect).
export interface Note {
  id: string
  contactId: string
  authorId: string
  content: string
  createdAt: string
  updatedAt: string
}

// Contact list for the picker. Notes hang off a contact, so the page starts from this list.
export interface ContactOption {
  id: string
  fullName: string
}

export function getContactOptions() {
  return apiFetch<ContactOption[]>('/contacts?limit=100&sortBy=fullName&sortOrder=asc')
}

export function getNotes(contactId: string) {
  return apiFetch<Note[]>(`/contacts/${contactId}/notes?limit=100`)
}

export function createNote(contactId: string, content: string) {
  return apiFetch<Note>(`/contacts/${contactId}/notes`, { method: 'POST', body: JSON.stringify({ content }) })
}

export function deleteNote(contactId: string, noteId: string) {
  return apiFetch<void>(`/contacts/${contactId}/notes/${noteId}`, { method: 'DELETE' })
}
