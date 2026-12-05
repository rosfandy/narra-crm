import { useQuery } from '@tanstack/react-query'
import { me } from '@/features/auth/services/authService'

// Shared session query. ProtectedRoute and pages read the same cache entry.
export const SESSION_QUERY_KEY = ['auth', 'me'] as const

export function useSession() {
  return useQuery({ queryKey: SESSION_QUERY_KEY, queryFn: me })
}
