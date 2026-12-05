import type { ReactNode } from 'react'

interface RecordChipProps {
  icon?: ReactNode
  label: string
}

export function RecordChip({ icon, label }: RecordChipProps) {
  return (
    <span className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded border border-[#ebecef] bg-[#f8f9fb] px-1.5 py-0.5 text-gray-900 transition-colors hover:bg-gray-100">
      {icon}
      <span className="truncate font-medium">{label}</span>
    </span>
  )
}
