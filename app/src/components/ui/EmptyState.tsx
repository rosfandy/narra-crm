import type { Icon } from '@phosphor-icons/react'

interface EmptyStateProps {
  icon: Icon
  title: string
  description: string
}

export function EmptyState({ icon: EmptyIcon, title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-gray-100 text-gray-500">
        <EmptyIcon size={20} />
      </div>
      <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
      <p className="max-w-xs text-xs text-gray-500">{description}</p>
    </div>
  )
}
