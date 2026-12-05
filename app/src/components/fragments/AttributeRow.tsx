import type { ReactNode } from 'react'
import type { Icon } from '@phosphor-icons/react'

interface AttributeRowProps {
  label: string
  icon?: Icon
  children: ReactNode
}

export function AttributeRow({ label, icon: LabelIcon, children }: AttributeRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 px-2 py-1.5 text-xs">
      <div className="flex w-28 shrink-0 items-center gap-2 text-gray-500">
        {LabelIcon && <LabelIcon size={14} className="text-gray-400" />}
        <span>{label}</span>
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-gray-900">{children}</div>
    </div>
  )
}
