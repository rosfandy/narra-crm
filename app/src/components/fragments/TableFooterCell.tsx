import type { ReactNode } from 'react'
import { clsx } from 'clsx'

interface TableFooterCellProps {
  width: string
  children?: ReactNode
  className?: string
}

export function TableFooterCell({ width, children, className }: TableFooterCellProps) {
  return (
    <div className={clsx('crm-cell flex shrink-0 items-center bg-[#fafafa] px-3 py-2', width, className)}>
      {children}
    </div>
  )
}
