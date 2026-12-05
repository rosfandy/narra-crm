import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'

type ButtonVariant = 'ghost' | 'outline' | 'pill' | 'primary' | 'danger'

const variants: Record<ButtonVariant, string> = {
  primary:
    'h-9 justify-center rounded-lg border border-blue-600 bg-blue-600 px-3 text-xs text-white shadow-sm hover:bg-[#004ac6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-blue-600',
  danger:
    'h-9 justify-center rounded-lg border border-rose-600 bg-rose-600 px-3 text-xs text-white shadow-sm hover:bg-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-rose-600',
  ghost:
    'px-2.5 py-1 rounded-md border border-transparent text-gray-700 hover:bg-gray-100 hover:border-gray-200',
  outline:
    'px-2.5 py-1 rounded-md border border-emerald-500/50 bg-white text-gray-800 shadow-xs hover:bg-gray-50',
  pill:
    'px-2.5 py-0.5 rounded-full border border-gray-200 bg-[#fafafa] text-gray-600 hover:bg-gray-100',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  icon?: ReactNode
  caret?: ReactNode
}

export function Button({ variant = 'ghost', icon, caret, children, className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        'flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-xs font-medium transition-colors',
        variants[variant],
        className,
      )}
      {...props}
    >
      {icon}
      <span>{children}</span>
      {caret}
    </button>
  )
}
