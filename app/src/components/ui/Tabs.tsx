import type { ReactNode } from 'react'
import { clsx } from 'clsx'

export interface TabItem {
  id: string
  label: string
  count?: number
  icon?: ReactNode
}

interface TabsProps {
  items: TabItem[]
  activeId: string
  onChange?: (id: string) => void
  variant?: 'underline' | 'pill'
}

export function Tabs({ items, activeId, onChange, variant = 'pill' }: TabsProps) {
  return (
    <div role="tablist" className={clsx('flex items-center gap-1', variant === 'underline' && 'gap-5')}>
      {items.map((item) => {
        const active = item.id === activeId
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(item.id)}
            className={clsx(
              'flex items-center gap-1.5 text-xs transition-colors',
              variant === 'pill' && 'rounded px-3 py-1',
              variant === 'pill' && (active ? 'bg-blue-50/80 font-semibold text-blue-700' : 'font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900'),
              variant === 'underline' && 'border-b-2 py-2.5 font-medium',
              variant === 'underline' && (active ? 'border-blue-600 font-semibold text-blue-700' : 'border-transparent text-gray-500 hover:text-gray-900'),
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.count !== undefined && <span className="font-mono text-[10px] text-gray-400">{item.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
