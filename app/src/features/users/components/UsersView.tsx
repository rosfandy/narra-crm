import { useMemo } from 'react'
import { Users, WarningCircle } from '@phosphor-icons/react'
import { EmptyState } from '@/components/ui/EmptyState'
import { useMembers } from '@/features/users/hooks/useMembers'
import type { Member } from '@/features/users/services/usersService'

export type MemberSortField = 'name' | 'joinedAt' | 'role'

const ROLE_LABEL = { owner: 'Owner', admin: 'Admin', member: 'Member' } as const
const ROLE_RANK: Record<Member['role'], number> = { owner: 0, admin: 1, member: 2 }

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

// The members endpoint has no sort, so the list is sorted here.
function sortMembers(members: Member[], field: MemberSortField, order: 'asc' | 'desc') {
  const dir = order === 'asc' ? 1 : -1
  return [...members].sort((a, b) => {
    if (field === 'name') return a.name.localeCompare(b.name) * dir
    if (field === 'role') return (ROLE_RANK[a.role] - ROLE_RANK[b.role]) * dir
    return (Date.parse(a.joinedAt) - Date.parse(b.joinedAt)) * dir
  })
}

export function UsersView({ sort }: { sort: { field: MemberSortField; order: 'asc' | 'desc' } }) {
  const members = useMembers()
  const sorted = useMemo(() => sortMembers(members.data ?? [], sort.field, sort.order), [members.data, sort.field, sort.order])

  if (members.isPending) return <p className="p-4 text-xs text-gray-500">Loading users…</p>
  if (members.isError) {
    return (
      <p role="alert" className="m-4 flex items-center gap-2 text-xs text-rose-700">
        <WarningCircle size={14} aria-hidden="true" />
        Could not load users.
      </p>
    )
  }
  if (members.data.length === 0) {
    return <EmptyState icon={Users} title="No users" description="Teammates in this workspace will be listed here." />
  }

  return (
    <div className="flex-1 overflow-auto bg-white">
      <table className="w-full table-fixed border-collapse text-left text-[12.5px] text-[#222]">
        <thead className="sticky top-0 z-10 bg-[#f9fafb] text-[12px] font-medium text-gray-600">
          <tr className="h-[34px]">
            <th className="px-3">Name</th>
            <th className="w-64 px-3">Email</th>
            <th className="w-32 px-3">Role</th>
            <th className="w-40 px-3">Joined</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((m) => (
            <tr key={m.id} className="h-[38px] border-b border-[#ebecef] hover:bg-[#f8fafc]">
              <td className="truncate px-3 font-medium text-gray-900">{m.name}</td>
              <td className="truncate px-3 font-mono text-[11.5px] text-gray-600">{m.email}</td>
              <td className="px-3 text-gray-700">{ROLE_LABEL[m.role]}</td>
              <td className="px-3 text-gray-600">{formatDate(m.joinedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
