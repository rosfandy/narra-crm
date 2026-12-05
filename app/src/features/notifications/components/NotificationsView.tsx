import { Bell, WarningCircle } from '@phosphor-icons/react'
import { useQuery } from '@tanstack/react-query'
import { EmptyState } from '@/components/ui/EmptyState'
import { getRecentActivities } from '@/features/notifications/services/notificationsService'

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

// Notifications are the workspace activity feed. Read-only in Phase 1; there is no per-user read state yet.
export function NotificationsView() {
  const activities = useQuery({ queryKey: ['activities', 'recent'], queryFn: getRecentActivities })

  if (activities.isPending) return <p className="p-4 text-xs text-gray-500">Loading activity…</p>
  if (activities.isError) {
    return (
      <p role="alert" className="m-4 flex items-center gap-2 text-xs text-rose-700">
        <WarningCircle size={14} aria-hidden="true" />
        Could not load activity.
      </p>
    )
  }
  if (activities.data.length === 0) {
    return <EmptyState icon={Bell} title="No activity yet" description="Changes to companies, people, deals and tasks appear here." />
  }

  return (
    <ul className="flex-1 divide-y divide-[#ebecef] overflow-auto bg-white text-[12.5px]">
      {activities.data.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
          <span className="min-w-0 truncate text-gray-900">{a.description}</span>
          <span className="shrink-0 font-mono text-[11px] text-gray-500">{formatWhen(a.createdAt)}</span>
        </li>
      ))}
    </ul>
  )
}
