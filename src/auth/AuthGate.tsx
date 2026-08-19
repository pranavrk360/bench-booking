import type { ReactNode } from 'react'
import { useAuth } from './AuthProvider'
import { LoginScreen } from './LoginScreen'

export function AuthGate({ children }: { children: ReactNode }) {
  const { loading, session, currentPerson } = useAuth()
  if (loading) return <main className="grid min-h-[100dvh] place-items-center bg-cream text-ink"><div className="text-center"><div className="mx-auto grid h-14 w-14 animate-pulse grid-cols-2 gap-1.5 rounded-[1.25rem] bg-ink p-3.5"><i className="rounded-sm bg-mint"/><i className="rounded-sm bg-mint"/><i className="rounded-sm bg-mint"/><i className="rounded-sm bg-coral"/></div><p className="mt-4 font-display text-xl font-black">BENCH</p><p className="mt-1 text-sm text-black/45">Loading your workspace…</p></div></main>
  if (!session || !currentPerson) return <LoginScreen/>
  return children
}

