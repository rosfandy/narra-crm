import { ArrowRight } from '@phosphor-icons/react'
import { Button } from '@/components/ui/Button'

interface LoginButtonProps {
  loading: boolean
}

// Global primary Button, specialised with the submit type and loading label.
export function LoginButton({ loading }: LoginButtonProps) {
  return (
    <Button
      type="submit"
      variant="primary"
      disabled={loading}
      className="mt-2 w-full"
      caret={!loading && <ArrowRight size={14} aria-hidden="true" />}
    >
      {loading ? 'Signing in…' : 'Sign in to Narra'}
    </Button>
  )
}
