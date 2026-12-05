import { clsx } from 'clsx'

export type StatusTone = 'emerald' | 'blue' | 'amber' | 'purple' | 'gray'

const tones: Record<StatusTone, string> = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  blue: 'border-blue-200 bg-blue-50 text-blue-700',
  amber: 'border-amber-200 bg-amber-50 text-amber-700',
  purple: 'border-purple-200 bg-purple-50 text-purple-700',
  gray: 'border-gray-200 bg-gray-100 text-gray-700',
}

interface StatusPillProps {
  tone: StatusTone
  children: string
  className?: string
}

export function StatusPill({ tone, children, className }: StatusPillProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-medium',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
