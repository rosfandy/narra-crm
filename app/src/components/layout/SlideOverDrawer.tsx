import { useState, type AnimationEvent, type ReactNode } from 'react'
import { ArrowsOutSimple, X } from '@phosphor-icons/react'
import { IconButton } from '@/components/ui/IconButton'

interface SlideOverDrawerProps {
  breadcrumb: ReactNode
  onClose: () => void
  children: ReactNode
}

// Absolutely positioned over the right edge of its nearest `relative` parent,
// so it overlays content instead of pushing it. Close plays the exit animation, then calls onClose.
export function SlideOverDrawer({ breadcrumb, onClose, children }: SlideOverDrawerProps) {
  const [closing, setClosing] = useState(false)

  const close = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose()
    else setClosing(true)
  }

  const handleAnimationEnd = (e: AnimationEvent<HTMLElement>) => {
    if (closing && e.animationName === 'drawer-out') onClose()
  }

  return (
    <aside
      onAnimationEnd={handleAnimationEnd}
      className={`absolute inset-y-0 right-0 z-20 flex w-[490px] flex-col overflow-hidden border-l border-[#ebecef] bg-white shadow-[-4px_0_16px_rgba(0,0,0,0.06)] ${
        closing ? 'animate-drawer-out' : 'animate-drawer-in'
      }`}
    >
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-[#ebecef] px-4">
        <div className="text-xs font-medium text-gray-500">{breadcrumb}</div>
        <div className="flex items-center gap-1">
          <IconButton label="Open in full page">
            <ArrowsOutSimple size={14} />
          </IconButton>
          <IconButton label="Close drawer" onClick={close}>
            <X size={14} />
          </IconButton>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto overflow-x-hidden">{children}</div>
    </aside>
  )
}
