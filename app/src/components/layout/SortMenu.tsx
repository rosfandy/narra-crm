import { useRef, useState } from 'react'
import { CaretDown, SortAscending } from '@phosphor-icons/react'
import { useMenuDismiss } from '@/components/layout/useMenuDismiss'

export interface SortOption<T extends string> {
  value: T
  label: string
}

export interface SortState<T extends string> {
  field: T
  order: 'asc' | 'desc'
}

interface SortMenuProps<T extends string> {
  options: SortOption<T>[]
  value: SortState<T>
  onChange: (next: SortState<T>) => void
}

// Sort dropdown for list toolbars. Choosing the active field again flips the direction.
export function SortMenu<T extends string>({ options, value, onChange }: SortMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  useMenuDismiss(open, () => setOpen(false), rootRef)
  const current = options.find((o) => o.value === value.field)

  const pick = (field: T) => {
    const order = field === value.field && value.order === 'asc' ? 'desc' : 'asc'
    onChange({ field, order })
    setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-[#fafafa] px-2.5 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-100"
      >
        <SortAscending size={12} className="text-gray-500" />
        <span>
          Sorted by <span className="font-semibold text-gray-900">{current?.label}</span>
          {value.order === 'desc' ? ' (desc)' : ''}
        </span>
        <CaretDown size={10} className="text-gray-500" />
      </button>

      {open && (
        <div role="menu" className="absolute top-full left-0 z-40 mt-1 w-48 rounded-lg border border-[#ebecef] bg-white py-1 text-xs shadow-md">
          {options.map((o) => {
            const active = o.value === value.field
            return (
              <button
                key={o.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => pick(o.value)}
                className="flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left text-gray-700 hover:bg-gray-100"
              >
                <span className={active ? 'font-semibold text-gray-900' : undefined}>{o.label}</span>
                {active && <span className="font-mono text-[10px] text-gray-500">{value.order === 'asc' ? 'A→Z' : 'Z→A'}</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
