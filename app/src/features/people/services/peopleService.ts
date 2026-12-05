import type { StatusTone } from '@/components/fragments/StatusPill'
import { apiFetch } from '@/lib/api'

export type ContactStatus = 'lead' | 'prospect' | 'customer' | 'inactive'

// API contact shape (narra-api contacts.service contactSelect).
export interface ApiContact {
  id: string
  fullName: string
  email: string | null
  phone: string | null
  jobTitle: string | null
  leadSource: string | null
  status: ContactStatus
  lastInteractionAt: string | null
  companyId: string | null
  ownerId: string
  createdAt: string
  updatedAt: string
  company: { id: string; name: string } | null
}

// GET /contacts/:id also returns the contact's deals.
export interface ApiContactDetail extends ApiContact {
  deals: { id: string; name: string; value: string; currency: string; pipelineStage: { name: string } }[]
}

// Fields the API accepts on create and update.
export interface ContactInput {
  fullName: string
  email?: string | null
  phone?: string | null
  jobTitle?: string | null
  leadSource?: string | null
  status?: ContactStatus
  companyId?: string | null
}

// UI shape used by PeopleTable.
export interface Person {
  id: string
  name: string
  initials: string
  avatarClass: string
  company: string | null
  email: string
  jobTitle: string
  status: { label: string; tone: StatusTone }
  phone?: string
  lastInteractionAt: string | null
}

const STATUS: Record<ContactStatus, { label: string; tone: StatusTone }> = {
  lead: { label: 'Lead', tone: 'gray' },
  prospect: { label: 'Prospect', tone: 'blue' },
  customer: { label: 'Customer', tone: 'emerald' },
  inactive: { label: 'Inactive', tone: 'amber' },
}

const AVATAR_CLASSES = [
  'bg-blue-100 text-blue-700',
  'bg-indigo-100 text-indigo-700',
  'bg-emerald-100 text-emerald-800',
  'bg-purple-100 text-purple-700',
  'bg-teal-100 text-teal-800',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-700',
  'bg-sky-100 text-sky-800',
]

// Stable avatar color per name, so a person keeps the same color across reloads.
function avatarFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return AVATAR_CLASSES[hash % AVATAR_CLASSES.length]
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export function toPerson(c: ApiContact): Person {
  return {
    id: c.id,
    name: c.fullName,
    initials: initialsOf(c.fullName),
    avatarClass: avatarFor(c.fullName),
    company: c.company?.name ?? null,
    email: c.email ?? '',
    jobTitle: c.jobTitle ?? '',
    status: STATUS[c.status],
    phone: c.phone ?? undefined,
    lastInteractionAt: c.lastInteractionAt,
  }
}

export type PersonSortField = 'fullName' | 'createdAt' | 'lastInteractionAt'
export type PersonStatusFilter = ContactStatus | 'all'

export async function getPeople(sortBy: PersonSortField, sortOrder: 'asc' | 'desc', status: PersonStatusFilter): Promise<Person[]> {
  const params = new URLSearchParams({ limit: '100', sortBy, sortOrder })
  if (status !== 'all') params.set('status', status)
  const rows = await apiFetch<ApiContact[]>(`/contacts?${params}`)
  return rows.map(toPerson)
}

export function getPerson(id: string) {
  return apiFetch<ApiContactDetail>(`/contacts/${id}`)
}

// id + name only, for pickers that attach a deal or task to a contact.
export async function getContactOptions() {
  const rows = await apiFetch<ApiContact[]>('/contacts?limit=100&sortBy=fullName&sortOrder=asc')
  return rows.map((c) => ({ id: c.id, name: c.fullName }))
}

export function createPerson(input: ContactInput) {
  return apiFetch<ApiContact>('/contacts', { method: 'POST', body: JSON.stringify(input) })
}

export function updatePerson(id: string, input: ContactInput) {
  return apiFetch<ApiContact>(`/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export function deletePerson(id: string) {
  return apiFetch<void>(`/contacts/${id}`, { method: 'DELETE' })
}
