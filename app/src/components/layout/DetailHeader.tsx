import type { ReactNode } from 'react'

interface DetailHeaderProps {
  breadcrumb: ReactNode
  status?: ReactNode
  actions?: ReactNode
}

export function DetailHeader({ breadcrumb, status, actions }: DetailHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between border-b border-[#ebecef] bg-white px-6">
      <div className="flex min-w-0 items-center gap-2">
        {breadcrumb}
        {status}
      </div>
      <div className="flex items-center gap-2">{actions}</div>
    </header>
  )
}
