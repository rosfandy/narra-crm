import { Sparkle } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { InsightsView } from '@/features/insights/components/InsightsView'

export function InsightsPage() {
  return (
    <AppShell>
      <PageHeader title="AI Insights" icon={Sparkle} iconClassName="text-violet-600" />
      <InsightsView />
    </AppShell>
  )
}
