import { CheckSquare } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { TasksView } from '@/features/tasks/components/TasksView'

export function TasksPage() {
  return (
    <AppShell>
      <PageHeader title="Tasks" icon={CheckSquare} />
      <TasksView />
    </AppShell>
  )
}
