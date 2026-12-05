import type { ReactNode } from 'react'
import { clsx } from 'clsx'

interface AvatarProps {
  children: ReactNode
  color: string
  shape?: 'square' | 'circle'
  className?: string
}

export function Avatar({ children, color, shape = 'square', className }: AvatarProps) {
  return (
    <div
      style={{ backgroundColor: color }}
      className={clsx(
        'flex h-4 w-4 shrink-0 items-center justify-center text-[9px] font-bold text-white',
        shape === 'square' ? 'rounded' : 'rounded-full',
        className,
      )}
    >
      {children}
    </div>
  )
}
