import { useState, type ReactNode } from 'react'
import { SidebarSimple } from '@phosphor-icons/react'
import { Sidebar } from '@/components/layout/Sidebar'
import { IconButton } from '@/components/ui/IconButton'

interface AppShellProps {
  children: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-white font-sans text-[13px] text-[#1f2937] antialiased select-none">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      {collapsed && (
        <div className="fixed top-2.5 left-2.5 z-30">
          <IconButton label="Expand sidebar" onClick={() => setCollapsed(false)} className="bg-white shadow-2xs">
            <SidebarSimple size={16} />
          </IconButton>
        </div>
      )}
      <main
        className={`flex h-full min-w-0 flex-1 flex-col overflow-hidden bg-white transition-[margin] duration-200 ease-out ${
          collapsed ? 'ml-0' : 'ml-64'
        }`}
      >
        {children}
      </main>
    </div>
  )
}
