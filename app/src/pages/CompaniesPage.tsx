import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Buildings, Plus } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { ViewToolbar } from '@/components/layout/ViewToolbar'
import type { SortState } from '@/components/layout/SortMenu'
import { Button } from '@/components/ui/Button'
import { CompaniesTable } from '@/features/companies/components/CompaniesTable'
import { CompanyForm } from '@/features/companies/components/CompanyForm'
import type { CompanySortField } from '@/features/companies/services/companiesService'

const SORT_OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'createdAt', label: 'Created' },
  { value: 'updatedAt', label: 'Updated' },
] as const satisfies ReadonlyArray<{ value: CompanySortField; label: string }>

export function CompaniesPage() {
  const [sort, setSort] = useState<SortState<CompanySortField>>({ field: 'name', order: 'asc' })
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  return (
    <AppShell>
      <PageHeader title="Companies" icon={Buildings} iconClassName="text-blue-600" />
      <ViewToolbar
        sort={sort}
        sortOptions={[...SORT_OPTIONS]}
        onSortChange={setSort}
        filter={
          <input
            type="search"
            aria-label="Search companies"
            placeholder="Search companies"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-56 rounded-full border border-gray-200 bg-[#fafafa] px-2.5 py-0.5 text-xs text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none"
          />
        }
        actions={
          <Button variant="outline" icon={<Plus size={12} />} onClick={() => setCreating(true)}>
            New company
          </Button>
        }
      />
      <CompaniesTable sort={sort} search={search} onSelect={(id) => navigate(`/companies/${id}`)} />
      {creating && <CompanyForm onClose={() => setCreating(false)} />}
    </AppShell>
  )
}
