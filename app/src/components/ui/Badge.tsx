import type { ReactNode } from 'react'
import { clsx } from 'clsx'

export type BadgeTone =
  | 'amber'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'sky'
  | 'rose'
  | 'purple'
  | 'gray'

const tones: Record<BadgeTone, string> = {
  amber: 'bg-[#fef3c7] text-[#92400e]',
  orange: 'bg-[#ffedd5] text-[#c2410c]',
  yellow: 'bg-[#fef08a] text-[#854d0e]',
  green: 'bg-[#dcfce7] text-[#15803d]',
  teal: 'bg-[#ccfbf1] text-[#115e59]',
  sky: 'bg-[#e0f2fe] text-[#0369a1]',
  rose: 'bg-[#ffe4e6] text-[#be123c]',
  purple: 'bg-[#f3e8ff] text-[#7e22ce]',
  gray: 'bg-gray-100 text-gray-700',
}

interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
  className?: string
}

export function Badge({ tone = 'gray', children, className }: BadgeProps) {
  return (
    <span
      className={clsx(
        'shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
