import { useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { PageHeader } from '@/components/layout/PageHeader'
import { Buildings } from '@phosphor-icons/react'

// Placeholder for sidebar routes without a Stitch design yet.
export function ComingSoonPage() {
  const { pathname } = useLocation()
  const title = pathname.split('/').filter(Boolean)[0]?.replace(/-/g, ' ') ?? 'Page'

  return (
    <AppShell>
      <PageHeader title={title.charAt(0).toUpperCase() + title.slice(1)} icon={Buildings} />
      <div className="flex flex-1 items-center justify-center text-xs text-gray-400">Not designed yet.</div>
    </AppShell>
  )
}
