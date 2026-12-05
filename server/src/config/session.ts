export const SESSION_COOKIE = 'narra_session'
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000

// Cookie flags per PRD §4.1: HTTP-only, SameSite=Lax. `secure` is on outside development.
export function sessionCookieOptions(secure: boolean) {
  return { httpOnly: true, sameSite: 'lax' as const, secure, path: '/' }
}
