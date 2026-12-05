import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '@/features/auth/hooks/useSession'
import { ApiError } from '@/lib/api'

// Gate for every private route. No session (401) sends the user to /login; other errors are thrown to the error boundary.
export function ProtectedRoute({ children }: { children: ReactNode }) {
  const session = useSession()

  if (session.isPending) return null
  if (session.error instanceof ApiError && session.error.status === 401) {
    return <Navigate to="/login" replace />
  }
  if (session.error) throw session.error
  return children
}
