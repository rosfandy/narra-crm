import { useEffect, useId, useRef, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

// Native <dialog> gives focus trapping, Escape handling and a backdrop for free.
// Clicks on the dialog element itself (not its content) are backdrop clicks.
export function Dialog({ open, title, onClose, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="m-auto w-full max-w-lg rounded-lg border border-[#ebecef] bg-white p-0 text-[12.5px] text-gray-900 shadow-xl backdrop:bg-black/30"
    >
      <div className="flex flex-col gap-3 p-4">
        <h2 id={titleId} className="text-sm font-semibold text-gray-900">
          {title}
        </h2>
        {children}
      </div>
      {footer && <div className="flex justify-end gap-2 border-t border-[#ebecef] px-4 py-3">{footer}</div>}
    </dialog>
  )
}
