import { lazy, Suspense, type ReactElement } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'
import { LoginPage } from '@/pages/LoginPage'
import { RegisterPage } from '@/pages/RegisterPage'

// Each page is its own chunk so the first load only pays for login and the shell it needs.
const HomePage = lazy(() => import('@/pages/HomePage').then((m) => ({ default: m.HomePage })))
const CompaniesPage = lazy(() => import('@/pages/CompaniesPage').then((m) => ({ default: m.CompaniesPage })))
const CompanyDetailPage = lazy(() => import('@/pages/CompanyDetailPage').then((m) => ({ default: m.CompanyDetailPage })))
const PeoplePage = lazy(() => import('@/pages/PeoplePage').then((m) => ({ default: m.PeoplePage })))
const ContactDetailPage = lazy(() => import('@/pages/ContactDetailPage').then((m) => ({ default: m.ContactDetailPage })))
const DealsPage = lazy(() => import('@/pages/DealsPage').then((m) => ({ default: m.DealsPage })))
const DealDetailPage = lazy(() => import('@/pages/DealDetailPage').then((m) => ({ default: m.DealDetailPage })))
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const TasksPage = lazy(() => import('@/pages/TasksPage').then((m) => ({ default: m.TasksPage })))
const NotesPage = lazy(() => import('@/pages/NotesPage').then((m) => ({ default: m.NotesPage })))
const UsersPage = lazy(() => import('@/pages/UsersPage').then((m) => ({ default: m.UsersPage })))
const AssistantPage = lazy(() => import('@/pages/AssistantPage').then((m) => ({ default: m.AssistantPage })))
const InsightsPage = lazy(() => import('@/pages/InsightsPage').then((m) => ({ default: m.InsightsPage })))
const ComingSoonPage = lazy(() => import('@/pages/ComingSoonPage').then((m) => ({ default: m.ComingSoonPage })))

// Every route except /login sits behind ProtectedRoute, which redirects to /login without a session.
const priv = (element: ReactElement) => <ProtectedRoute>{element}</ProtectedRoute>

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="p-4 text-xs text-gray-500">Loading…</p>}>
        <Routes>
          <Route path="/" element={priv(<HomePage />)} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/companies" element={priv(<CompaniesPage />)} />
          <Route path="/companies/:companyId" element={priv(<CompanyDetailPage />)} />
          <Route path="/people" element={<Navigate to="/contacts" replace />} />
          <Route path="/contacts" element={priv(<PeoplePage />)} />
          <Route path="/contacts/:contactId" element={priv(<ContactDetailPage />)} />
          <Route path="/deals" element={priv(<DealsPage />)} />
          <Route path="/deals/:dealId" element={priv(<DealDetailPage />)} />
          <Route path="/notifications" element={priv(<NotificationsPage />)} />
          <Route path="/settings/profile" element={priv(<SettingsPage tab="profile" />)} />
          <Route path="/settings/preferences" element={priv(<SettingsPage tab="preferences" />)} />
          <Route path="/settings/pipeline" element={priv(<SettingsPage tab="pipeline" />)} />
          <Route path="/tasks" element={priv(<TasksPage />)} />
          <Route path="/notes" element={priv(<NotesPage />)} />
          <Route path="/users" element={priv(<UsersPage />)} />
          <Route path="/assistant" element={priv(<AssistantPage />)} />
          <Route path="/insights" element={priv(<InsightsPage />)} />
          <Route path="*" element={priv(<ComingSoonPage />)} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
