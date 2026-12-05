import type { ReactNode } from 'react'
import { clsx } from 'clsx'

interface TableHeaderCellProps {
  icon?: ReactNode
  label: string
  trailing?: ReactNode
  width: string
  className?: string
}

export function TableHeaderCell({ icon, label, trailing, width, className }: TableHeaderCellProps) {
  return (
    <th className={clsx('crm-header-cell bg-[#fcfdfe] px-3 py-2 text-gray-700', width, className)}>
      <div className="flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-1.5">
          {icon}
          <span className="truncate">{label}</span>
        </div>
        {trailing}
      </div>
    </th>
  )
}
