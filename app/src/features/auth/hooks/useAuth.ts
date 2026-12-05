import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { login, logout, register } from '@/features/auth/services/authService'
import { ApiError } from '@/lib/api'
import { SESSION_QUERY_KEY } from '@/features/auth/hooks/useSession'

// Message for a failed auth call. Validation errors name the field; other errors use the API message.
export function authErrorMessage(err: unknown, fallback: string) {
  if (!(err instanceof ApiError)) return fallback
  const first = err.details.find((d): d is { message: string } => typeof d === 'object' && d !== null && 'message' in d)
  return first?.message ?? err.message
}

export function useAuth() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Runs an auth call, refreshes the session cache, then opens the app.
  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setError(null)
    setLoading(true)
    try {
      await action()
      // Drop any cached 'signed out' state so ProtectedRoute refetches /auth/me with the new cookie.
      await queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY })
      navigate('/')
    } catch (err) {
      setError(authErrorMessage(err, fallback))
      setLoading(false)
    }
  }

  const submit = (email: string, password: string) => run(() => login(email, password), 'Sign in failed.')

  const signUp = (name: string, email: string, password: string) =>
    run(() => register(name, email, password), 'Could not create your account.')

  // Clears the local session even if the API call fails, so the user is never stuck signed in on this device.
  const signOut = async () => {
    await logout().catch(() => undefined)
    queryClient.removeQueries({ queryKey: SESSION_QUERY_KEY })
    navigate('/login', { replace: true })
  }

  return { submit, signUp, signOut, loading, error }
}
