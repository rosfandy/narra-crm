import type { Icon } from '@phosphor-icons/react'
import {
  Buildings,
  CaretDown,
  CheckSquare,
  Command,
  CurrencyDollarSimple,
  GitBranch,
  SidebarSimple,
  Sliders,
  ChartLine,
  ChatCircle,
  SquaresFour,
  User,
  UserCircle,
  Users,
} from '@phosphor-icons/react'
import { NavLink } from 'react-router-dom'
import { clsx } from 'clsx'
import { SettingsMenu } from '@/components/layout/SettingsMenu'
import { useSession } from '@/features/auth/hooks/useSession'

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

interface NavItem {
  label: string
  to: string
  icon: Icon
  iconClassName?: string
}

// PRD 11.2: the workspace group is the five core CRM pages.
const workspaceNav: NavItem[] = [
  { label: 'Overview', to: '/', icon: SquaresFour, iconClassName: 'text-blue-600' },
  { label: 'Contacts', to: '/contacts', icon: User, iconClassName: 'text-blue-500' },
  { label: 'Companies', to: '/companies', icon: Buildings, iconClassName: 'text-blue-600' },
  { label: 'Deals', to: '/deals', icon: CurrencyDollarSimple, iconClassName: 'text-amber-500' },
  { label: 'Tasks', to: '/tasks', icon: CheckSquare, iconClassName: 'text-emerald-600' },
]

// PRD 11.2: the intelligence group. Customer Memory lives on the contact page.
const intelligenceNav: NavItem[] = [
  { label: 'AI Assistant', to: '/assistant', icon: ChatCircle, iconClassName: 'text-violet-600' },
  { label: 'AI Insights', to: '/insights', icon: ChartLine, iconClassName: 'text-violet-600' },
]

// PRD 11.2: the settings group.
const settingsNav: NavItem[] = [
  { label: 'Profile', to: '/settings/profile', icon: UserCircle, iconClassName: 'text-gray-500' },
  { label: 'Preferences', to: '/settings/preferences', icon: Sliders, iconClassName: 'text-gray-500' },
  { label: 'Pipeline Settings', to: '/settings/pipeline', icon: GitBranch, iconClassName: 'text-gray-500' },
  { label: 'Workspace members', to: '/users', icon: Users, iconClassName: 'text-sky-500' },
]

function NavRow({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.to === '/'}
      className={({ isActive }) =>
        clsx(
          'flex items-center justify-between rounded-md px-2.5 py-1 text-gray-600 transition-colors hover:bg-[#efeff1]',
          isActive && 'bg-[#e9ecef] font-semibold text-[#111827]',
        )
      }
    >
      {({ isActive }) => (
        <div className="flex items-center gap-2.5">
          <Icon size={16} className={item.iconClassName ?? 'text-gray-500'} weight={isActive ? 'fill' : 'regular'} />
          <span>{item.label}</span>
        </div>
      )}
    </NavLink>
  )
}

function SectionLabel({ children }: { children: string }) {
  return (
    <div className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold tracking-wider text-gray-400 uppercase">
      <CaretDown size={10} />
      <span>{children}</span>
    </div>
  )
}

interface SidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const session = useSession()

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col justify-between border-r border-[#ebecef] bg-[#fbfbfb] transition-transform duration-200 ease-out ${
        collapsed ? '-translate-x-full' : 'translate-x-0'
      }`}
    >
      <div className="flex h-full flex-col overflow-y-auto">
        <div className="flex h-12 items-center justify-between border-b border-[#f1f2f4] px-3">
          <div className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 hover:bg-black/5">
            <div className="flex h-5 w-5 items-center justify-center rounded bg-[#0b1c30] text-[11px] font-semibold text-[#f8f9ff]">
              N
            </div>
            <span className="text-sm font-semibold text-[#111827]">Narra</span>
            <CaretDown size={12} className="font-bold text-gray-500" />
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-label="Collapse sidebar"
            className="rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
          >
            <SidebarSimple size={16} />
          </button>
        </div>

        <div className="p-2.5 pb-2">
          <div className="flex cursor-pointer items-center justify-between rounded-lg bg-[#f0f1f3] px-2.5 py-1.5 text-gray-500 transition-colors hover:bg-[#e7e8eb]">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-600">
              <Command size={14} />
              <span>Quick actions</span>
            </div>
            <div className="flex items-center gap-1">
              <kbd className="rounded border border-gray-300 bg-white px-1 py-0.5 font-mono text-[10px] text-gray-400 shadow-2xs">⌘K</kbd>
              <kbd className="rounded border border-gray-300 bg-white px-1 py-0.5 font-mono text-[10px] text-gray-400 shadow-2xs">/</kbd>
            </div>
          </div>
        </div>

        <nav className="space-y-0.5 px-2 text-[13px] font-medium">
          {workspaceNav.map((item) => (
            <NavRow key={item.label} item={item} />
          ))}
        </nav>

        <div className="mt-4 px-2">
          <SectionLabel>Intelligence</SectionLabel>
          <nav className="mt-0.5 space-y-0.5 text-[13px] font-medium">
            {intelligenceNav.map((item) => (
              <NavRow key={item.label} item={item} />
            ))}
          </nav>
        </div>

        <div className="mt-4 px-2 pb-6">
          <SectionLabel>Settings</SectionLabel>
          <nav className="mt-0.5 space-y-0.5 text-[13px] font-medium">
            {settingsNav.map((item) => (
              <NavRow key={item.label} item={item} />
            ))}
          </nav>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#ebecef] bg-[#fbfbfb] p-2">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-400 text-xs font-medium text-white">
            {initials(session.data?.name ?? '')}
          </div>
          <span className="truncate text-xs font-medium text-gray-700">{session.data?.name}</span>
        </div>
        <SettingsMenu />
      </div>
    </aside>
  )
}
