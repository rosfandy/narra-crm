import { Link, Navigate } from 'react-router-dom'
import { RegisterForm } from '@/features/auth/components/RegisterForm'
import { useSession } from '@/features/auth/hooks/useSession'

// Creates the account, a workspace, and the default pipeline stages on the backend, then signs in.
export function RegisterPage() {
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
          <div className="rounded-xl border border-[#c3c6d7]/40 bg-white p-5 shadow-[0_1px_3px_rgba(11,28,48,0.04),0_6px_16px_rgba(11,28,48,0.03)] sm:p-8">
            <div className="mb-6 flex flex-col gap-1.5">
              <h1 className="text-xl font-semibold tracking-tight text-[#0b1c30]">Create your workspace</h1>
              <p className="text-xs leading-relaxed text-[#565e74]">
                You will be the owner. Invite teammates later.
              </p>
            </div>

            <RegisterForm />

            <div className="mt-5 flex items-center justify-center border-t border-[#c3c6d7]/20 pt-4 text-xs text-[#565e74]">
              <span>Already have an account?&nbsp;</span>
              <Link to="/login" className="font-medium text-blue-600 hover:underline">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="flex h-12 items-center border-t border-[#c3c6d7]/30 bg-white/50 px-6 text-xs text-[#565e74] md:px-12">
        <span>Ac 2026 Narra</span>
      </footer>
    </div>
  )
}
