import type { ReactNode } from 'react'
import { clsx } from 'clsx'

interface CardProps {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}

export function Card({ title, action, children, className }: CardProps) {
  return (
    <section className={clsx('rounded-md border border-[#ebecef] bg-white p-4 shadow-2xs', className)}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between border-b border-[#f1f2f4] pb-3">
          <h2 className="text-xs font-semibold text-gray-900">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}
