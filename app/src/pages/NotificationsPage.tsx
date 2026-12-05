import { Bell } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { NotificationsView } from '@/features/notifications/components/NotificationsView'

export function NotificationsPage() {
  return (
    <AppShell>
      <PageHeader title="Notifications" icon={Bell} iconClassName="text-blue-600" />
      <NotificationsView />
    </AppShell>
  )
}
