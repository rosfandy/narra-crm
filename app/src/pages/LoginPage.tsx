import { Link, Navigate } from 'react-router-dom'
import { Key, Buildings } from '@phosphor-icons/react'
import { LoginForm } from '@/features/auth/components/LoginForm'
import { useSession } from '@/features/auth/hooks/useSession'

// shortcut: SSO, passkey and password reset are not built yet; shown disabled with "Coming soon" until the backend supports them.
const comingSoonClass =
  'flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#c3c6d7]/40 bg-white px-3 text-xs font-medium text-[#565e74] cursor-not-allowed'
const badgeClass = 'shrink-0 text-[10px] text-[#737686]'

export function LoginPage() {
  // Already signed in: skip the form and go to the app.
  const session = useSession()
  if (session.data) return <Navigate to="/" replace />

  return (
    <div className="flex min-h-screen flex-col bg-[#f8f9ff] font-sans text-[#0b1c30] antialiased">
      <header className="flex h-14 items-center border-b border-[#c3c6d7]/30 bg-white/80 px-6 md:px-12">
        <div className="flex items-center gap-2.5">
          <div className="flex h-6 w-6 items-center justify-center rounded bg-[#0b1c30] text-xs font-semibold tracking-tight text-[#f8f9ff]">
            N
          </div>
          <span className="text-sm font-semibold tracking-tight">Narra</span>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          <div className="rounded-xl border border-[#c3c6d7]/40 bg-white p-5 sm:p-8 shadow-[0_1px_3px_rgba(11,28,48,0.04),0_6px_16px_rgba(11,28,48,0.03)]">
            <div className="mb-6 flex flex-col gap-1.5">
              <h1 className="text-xl font-semibold tracking-tight text-[#0b1c30]">Sign in to your workspace</h1>
              <p className="text-xs leading-relaxed text-[#565e74]">
                Enter your organization credentials or continue with Single Sign-On.
              </p>
            </div>

            <div className="mb-6 flex flex-col gap-3">
              <button type="button" disabled className={comingSoonClass}>
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>Continue with Google Workspace</span>
                <span className={badgeClass}>Coming soon</span>
              </button>
              <button type="button" disabled className={comingSoonClass}>
                <Buildings size={16} aria-hidden="true" className="text-[#565e74]" />
                <span>Single Sign-On (SAML / Okta)</span>
                <span className={badgeClass}>Coming soon</span>
              </button>
            </div>

            <div className="relative mb-6 flex items-center justify-center">
              <div className="w-full border-t border-[#c3c6d7]/30" />
              <span className="absolute bg-white px-3 font-mono text-[11px] tracking-wider text-[#565e74] uppercase">
                or email
              </span>
            </div>

            <LoginForm />

            <div className="mt-5 flex flex-col items-center gap-3 border-t border-[#c3c6d7]/20 pt-4 text-xs text-[#565e74]">
              <p>
                New to Narra?&nbsp;
                <Link to="/register" className="font-medium text-blue-600 hover:underline">
                  Create an account
                </Link>
              </p>
              <button type="button" disabled className="flex cursor-not-allowed items-center gap-1.5 whitespace-nowrap">
                <Key size={15} aria-hidden="true" />
                <span>Sign in with hardware passkey (FIDO2)</span>
                <span className={badgeClass}>Coming soon</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="flex h-12 items-center border-t border-[#c3c6d7]/30 bg-white/50 px-6 text-xs text-[#565e74] md:px-12">
        <span>© 2026 Narra</span>
      </footer>
    </div>
  )
}
