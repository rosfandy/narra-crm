import { Note } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { NotesView } from '@/features/notes/components/NotesView'

export function NotesPage() {
  return (
    <AppShell>
      <PageHeader title="Notes" icon={Note} />
      <NotesView />
    </AppShell>
  )
}
