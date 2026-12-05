import type { ReactNode } from 'react'
import { SortMenu, type SortOption, type SortState } from '@/components/layout/SortMenu'

interface ViewToolbarProps<T extends string> {
  // Pages pass only the controls their data supports. A row with nothing in it is not rendered.
  sort?: SortState<T>
  sortOptions?: SortOption<T>[]
  onSortChange?: (next: SortState<T>) => void
  filter?: ReactNode
  actions?: ReactNode
}

export function ViewToolbar<T extends string>({ sort, sortOptions, onSortChange, filter, actions }: ViewToolbarProps<T>) {
  const hasSort = Boolean(sort && sortOptions && onSortChange)

  return (
    <>
      {actions && <div className="flex h-10 shrink-0 items-center justify-end border-b border-[#ebecef] bg-white px-4">{actions}</div>}

      {(hasSort || filter) && (
        <div className="flex h-9 shrink-0 items-center gap-2 border-b border-[#ebecef] bg-white px-4">
          {sort && sortOptions && onSortChange && <SortMenu options={sortOptions} value={sort} onChange={onSortChange} />}
          {filter}
        </div>
      )}
    </>
  )
}
