import { useState } from 'react'
import { Users } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { ViewToolbar } from '@/components/layout/ViewToolbar'
import type { SortState } from '@/components/layout/SortMenu'
import { UsersView, type MemberSortField } from '@/features/users/components/UsersView'

const SORT_OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'joinedAt', label: 'Joined' },
  { value: 'role', label: 'Role' },
] as const satisfies ReadonlyArray<{ value: MemberSortField; label: string }>

export function UsersPage() {
  const [sort, setSort] = useState<SortState<MemberSortField>>({ field: 'name', order: 'asc' })

  return (
    <AppShell>
      <PageHeader title="Users" icon={Users} iconClassName="text-sky-500" />
      <ViewToolbar sort={sort} sortOptions={[...SORT_OPTIONS]} onSortChange={setSort} />
      <UsersView sort={sort} />
    </AppShell>
  )
}
