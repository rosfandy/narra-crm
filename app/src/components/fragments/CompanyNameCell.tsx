import type { ReactNode } from 'react'
import { Avatar } from '@/components/ui/Avatar'

interface CompanyNameCellProps {
  name: string
  initial: string
  color: string
  icon?: ReactNode
}

export function CompanyNameCell({ name, initial, color, icon }: CompanyNameCellProps) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar color={color}>{icon ?? initial}</Avatar>
      <span className="truncate font-medium text-gray-900">{name}</span>
    </div>
  )
}
