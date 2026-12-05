import { clsx } from 'clsx'

interface StrengthBarsProps {
  level: 1 | 2 | 3 | 4 | 5
  label?: string
}

// Five-segment signal meter, filled up to `level`.
export function StrengthBars({ level, label }: StrengthBarsProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n} className={clsx('h-3 w-1.5 rounded-sm', n <= level ? 'bg-blue-600' : 'bg-gray-200')} />
        ))}
      </div>
      {label && <span className="font-mono text-[11px] text-gray-500">{label}</span>}
    </div>
  )
}
