import type { InputHTMLAttributes, ReactNode } from 'react'
import { clsx } from 'clsx'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  labelAside?: ReactNode
  trailing?: ReactNode
}

export function Input({ label, labelAside, trailing, className, id, ...props }: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={inputId} className="text-xs font-medium text-[#0b1c30]">
          {label}
        </label>
        {labelAside}
      </div>
      <div className="relative">
        <input
          id={inputId}
          className={clsx(
            'h-9 w-full rounded-lg border border-[#c3c6d7]/60 bg-[#eff4ff]/40 px-3 text-xs text-[#0b1c30] outline-none transition-colors placeholder:text-[#565e74]/60 hover:border-[#737686]/70 focus:border-blue-600 focus:bg-white disabled:cursor-not-allowed disabled:opacity-60',
            trailing && 'pr-9',
            className,
          )}
          {...props}
        />
        {trailing && <div className="absolute inset-y-0 right-2.5 flex items-center">{trailing}</div>}
      </div>
    </div>
  )
}
