import { useState, type FormEvent } from 'react'
import { Eye, EyeSlash, WarningCircle } from '@phosphor-icons/react'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/features/auth/hooks/useAuth'

export function RegisterForm() {
  const { signUp, loading, error } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void signUp(name, email, password)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Input
        label="Full name"
        autoComplete="name"
        required
        placeholder="Jane Doe"
        value={name}
        disabled={loading}
        onChange={(e) => setName(e.target.value)}
      />
      <Input
        label="Work email"
        labelAside={<span className="font-mono text-[11px] text-[#565e74]">name@company.com</span>}
        type="email"
        autoComplete="email"
        required
        placeholder="name@company.com"
        value={email}
        disabled={loading}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        label="Password"
        labelAside={<span className="text-[11px] text-[#565e74]">At least 8 characters</span>}
        type={showPassword ? 'text' : 'password'}
        autoComplete="new-password"
        required
        minLength={8}
        value={password}
        disabled={loading}
        onChange={(e) => setPassword(e.target.value)}
        trailing={
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-[#565e74] transition-colors hover:text-[#0b1c30] focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {showPassword ? <EyeSlash size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
          </button>
        }
      />
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <WarningCircle size={14} aria-hidden="true" className="shrink-0" />
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={loading} className="mt-2 w-full">
        {loading ? 'Creating account…' : 'Create account'}
      </Button>
    </form>
  )
}
