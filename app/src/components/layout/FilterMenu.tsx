import { useRef, useState } from 'react'
import { Check, CaretDown, Sliders } from '@phosphor-icons/react'
import { useMenuDismiss } from '@/components/layout/useMenuDismiss'

export interface FilterOption<T extends string> {
  value: T
  label: string
}

interface FilterMenuProps<T extends string> {
  label: string
  options: FilterOption<T>[]
  value: T
  onChange: (next: T) => void
}

// Single-choice filter dropdown for list toolbars. Pages pick the option that means "no filter".
export function FilterMenu<T extends string>({ label, options, value, onChange }: FilterMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  useMenuDismiss(open, () => setOpen(false), rootRef)
  const current = options.find((o) => o.value === value)

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center gap-1.5 rounded-full border border-gray-200 bg-[#fafafa] px-2.5 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-100"
      >
        <Sliders size={12} className="text-gray-500" />
        <span>
          {label} <span className="font-semibold text-gray-900">{current?.label}</span>
        </span>
        <CaretDown size={10} className="text-gray-500" />
      </button>

      {open && (
        <div role="menu" className="absolute top-full left-0 z-40 mt-1 w-48 rounded-lg border border-[#ebecef] bg-white py-1 text-xs shadow-md">
          {options.map((o) => {
            const active = o.value === value
            return (
              <button
                key={o.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onChange(o.value)
                  setOpen(false)
                }}
                className="flex w-full cursor-pointer items-center justify-between px-3 py-1.5 text-left text-gray-700 hover:bg-gray-100"
              >
                <span className={active ? 'font-semibold text-gray-900' : undefined}>{o.label}</span>
                {active && <Check size={12} className="text-gray-900" aria-hidden="true" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
