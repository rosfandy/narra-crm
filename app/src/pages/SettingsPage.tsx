import { useNavigate } from 'react-router-dom'
import { Gear } from '@phosphor-icons/react'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { Tabs } from '@/components/ui/Tabs'
import { PipelineSettings } from '@/features/settings/components/PipelineSettings'
import { PreferencesSettings } from '@/features/settings/components/PreferencesSettings'
import { ProfileSettings } from '@/features/settings/components/ProfileSettings'

export type SettingsTab = 'profile' | 'preferences' | 'pipeline'

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'preferences', label: 'Preferences' },
  { id: 'pipeline', label: 'Pipeline Settings' },
]

export function SettingsPage({ tab }: { tab: SettingsTab }) {
  const navigate = useNavigate()

  return (
    <AppShell>
      <PageHeader title="Settings" icon={Gear} iconClassName="text-gray-500" />
      <div className="border-b border-[#ebecef] px-4 py-2">
        <Tabs items={TABS} activeId={tab} onChange={(id) => navigate(`/settings/${id}`)} variant="underline" />
      </div>
      <div className="flex-1 overflow-auto bg-[#f8f9fb] p-4">
        {tab === 'profile' && <ProfileSettings />}
        {tab === 'preferences' && <PreferencesSettings />}
        {tab === 'pipeline' && <PipelineSettings />}
      </div>
    </AppShell>
  )
}
