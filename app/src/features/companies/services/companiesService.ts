import type { Tag } from '@/components/fragments/TagList'
import { apiFetch } from '@/lib/api'

// API company shape (narra-api companies.service companySelect).
export interface ApiCompany {
  id: string
  name: string
  website: string | null
  industry: string | null
  description: string | null
  phone: string | null
  address: string | null
  ownerId: string
  createdAt: string
  updatedAt: string
}

// UI shape used by CompaniesTable. initial and color are derived from the name, not stored.
export interface Company {
  id: string
  name: string
  initial: string
  color: string
  domain: string
  categories: Tag[]
  description: string
}

export type CompanySortField = 'name' | 'createdAt' | 'updatedAt'

const PALETTE = ['#e72b43', '#06b6d4', '#3b82f6', '#0d9488', '#16a34a', '#059669', '#eab308', '#0284c7', '#6366f1', '#dc2626']

// Stable color per name so a company keeps the same avatar across reloads.
function colorFor(name: string) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[hash % PALETTE.length]
}

function domainOf(website: string | null) {
  return website ? website.replace(/^https?:\/\//, '').replace(/\/$/, '') : ''
}

// Industry is the only category the API stores, so it becomes a single tag.
export function toCompany(c: ApiCompany): Company {
  return {
    id: c.id,
    name: c.name,
    initial: c.name.slice(0, 1).toUpperCase(),
    color: colorFor(c.name),
    domain: domainOf(c.website),
    categories: c.industry ? [{ label: c.industry, tone: 'amber' }] : [],
    description: c.description ?? '',
  }
}

export async function getCompanies(sortBy: CompanySortField, sortOrder: 'asc' | 'desc', search: string): Promise<Company[]> {
  const params = new URLSearchParams({ limit: '100', sortBy, sortOrder })
  if (search.trim()) params.set('search', search.trim())
  const rows = await apiFetch<ApiCompany[]>(`/companies?${params}`)
  return rows.map(toCompany)
}

// id + name only, for pickers that attach a contact or deal to a company.
export async function getCompanyOptions() {
  const rows = await apiFetch<ApiCompany[]>('/companies?limit=100&sortBy=name&sortOrder=asc')
  return rows.map((c) => ({ id: c.id, name: c.name }))
}

// Fields the API accepts on create and update.
export interface CompanyInput {
  name: string
  website?: string | null
  industry?: string | null
  description?: string | null
  phone?: string | null
  address?: string | null
}

export interface CompanyContact {
  id: string
  fullName: string
  email: string | null
  jobTitle: string | null
  status: string
}

export interface CompanyDeal {
  id: string
  name: string
  value: string
  currency: string
  pipelineStage: { name: string; position: number }
}

export interface CompanyActivity {
  id: string
  activityType: string
  description: string
  createdAt: string
}

export function getCompany(id: string) {
  return apiFetch<ApiCompany>(`/companies/${id}`)
}

export function createCompany(input: CompanyInput) {
  return apiFetch<ApiCompany>('/companies', { method: 'POST', body: JSON.stringify(input) })
}

export function updateCompany(id: string, input: CompanyInput) {
  return apiFetch<ApiCompany>(`/companies/${id}`, { method: 'PATCH', body: JSON.stringify(input) })
}

export function deleteCompany(id: string) {
  return apiFetch<void>(`/companies/${id}`, { method: 'DELETE' })
}

export async function getCompanyContacts(id: string) {
  return apiFetch<CompanyContact[]>(`/companies/${id}/contacts?limit=100`)
}

export async function getCompanyDeals(id: string) {
  return apiFetch<CompanyDeal[]>(`/companies/${id}/deals?limit=100`)
}

export async function getCompanyActivities(id: string) {
  return apiFetch<CompanyActivity[]>(`/companies/${id}/activities?limit=50`)
}
