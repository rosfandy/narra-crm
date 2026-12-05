import type { Icon } from '@phosphor-icons/react'
import { Bell, Info } from '@phosphor-icons/react'
import { Link } from 'react-router-dom'

interface PageHeaderProps {
  title: string
  icon: Icon
  iconClassName?: string
}

export function PageHeader({ title, icon: TitleIcon, iconClassName }: PageHeaderProps) {
  return (
    <header className="flex h-10 shrink-0 items-center gap-2 border-b border-[#ebecef] px-4 text-xs font-medium text-gray-800">
      <div className="flex items-center gap-1.5">
        <TitleIcon size={14} weight="fill" className={iconClassName} />
        <span className="text-[13px] font-semibold text-gray-900">{title}</span>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Link to="/notifications" aria-label="Notifications" className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700">
          <Bell size={14} />
        </Link>
        <Info size={14} className="cursor-pointer text-gray-400 hover:text-gray-600" />
      </div>
    </header>
  )
}
