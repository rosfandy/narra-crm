import { useEffect, useRef, useState } from 'react'
import { Gear, SignOut } from '@phosphor-icons/react'
import { useAuth } from '@/features/auth/hooks/useAuth'
import { useSession } from '@/features/auth/hooks/useSession'

// Gear button that opens a menu above it. Closes on outside click, Escape, or choosing an item.
export function SettingsMenu() {
  const session = useSession()
  const { signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Settings"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="rounded p-1 text-gray-400 hover:text-gray-600"
      >
        <Gear size={16} />
      </button>

      {open && (
        <div role="menu" className="absolute bottom-full right-0 z-40 mb-2 w-56 rounded-lg border border-[#ebecef] bg-white py-1 text-xs shadow-md">
          {session.data && (
            <div className="border-b border-[#f1f2f4] px-3 py-2">
              <p className="truncate font-medium text-gray-900">{session.data.name}</p>
              <p className="truncate text-gray-500">{session.data.email}</p>
            </div>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              void signOut()
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-gray-700 hover:bg-gray-100"
          >
            <SignOut size={14} aria-hidden="true" />
            Log out
          </button>
        </div>
      )}
    </div>
  )
}
