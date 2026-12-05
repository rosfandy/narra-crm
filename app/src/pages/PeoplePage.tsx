import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, User } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { ViewToolbar } from '@/components/layout/ViewToolbar'
import type { SortState } from '@/components/layout/SortMenu'
import { FilterMenu, type FilterOption } from '@/components/layout/FilterMenu'
import { Button } from '@/components/ui/Button'
import { PeopleTable } from '@/features/people/components/PeopleTable'
import { PersonForm } from '@/features/people/components/PersonForm'
import { usePeople } from '@/features/people/hooks/usePeople'
import type { PersonSortField, PersonStatusFilter } from '@/features/people/services/peopleService'

const SORT_OPTIONS = [
  { value: 'fullName', label: 'Name' },
  { value: 'createdAt', label: 'Created' },
  { value: 'lastInteractionAt', label: 'Last interaction' },
] as const satisfies ReadonlyArray<{ value: PersonSortField; label: string }>

const STATUS_OPTIONS: FilterOption<PersonStatusFilter>[] = [
  { value: 'all', label: 'All' },
  { value: 'lead', label: 'Lead' },
  { value: 'prospect', label: 'Prospect' },
  { value: 'customer', label: 'Customer' },
  { value: 'inactive', label: 'Inactive' },
]

export function PeoplePage() {
  const [sort, setSort] = useState<SortState<PersonSortField>>({ field: 'fullName', order: 'asc' })
  const [status, setStatus] = useState<PersonStatusFilter>('all')
  const [creating, setCreating] = useState(false)
  const people = usePeople(sort, status)
  const navigate = useNavigate()

  return (
    <AppShell>
      <div className="flex min-h-0 flex-1 flex-col">
        <PageHeader title="Contacts" icon={User} iconClassName="text-blue-600" />
        <ViewToolbar
          sort={sort}
          sortOptions={[...SORT_OPTIONS]}
          onSortChange={setSort}
          filter={<FilterMenu label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />}
          actions={
            <Button variant="outline" icon={<Plus size={12} />} onClick={() => setCreating(true)}>
              New contact
            </Button>
          }
        />
        <PeopleTable people={people} onSelect={(id) => navigate(`/contacts/${id}`)} />
      </div>
      {creating && <PersonForm onClose={() => setCreating(false)} />}
    </AppShell>
  )
}
