import { ChatCircle } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { AssistantView } from '@/features/assistant/components/AssistantView'

export function AssistantPage() {
  return (
    <AppShell>
      <PageHeader title="AI Assistant" icon={ChatCircle} iconClassName="text-violet-600" />
      <AssistantView />
    </AppShell>
  )
}
