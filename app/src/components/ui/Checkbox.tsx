import { clsx } from 'clsx'

interface CheckboxProps {
  checked?: boolean
  onChange?: (checked: boolean) => void
  label: string
  className?: string
}

export function Checkbox({ checked = false, onChange, label, className }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange?.(!checked)}
      className={clsx(
        'mx-auto block h-3.5 w-3.5 cursor-pointer rounded-full border border-gray-300 hover:border-gray-400',
        checked && 'border-blue-600 bg-blue-600',
        className,
      )}
    />
  )
}
