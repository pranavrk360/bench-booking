import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Person } from '../domain/types'
import { AccountNotConfiguredError, BackendUnavailableError, InactiveUserError, InvalidCredentialsError } from '../domain/errors'
import { mapPerson } from '../data/supabaseBookingRepository'
import { supabase } from '../lib/supabase'
import { usernameToInternalEmail } from './auth'

type CurrentPersonRow = { id: string; username: string; display_name: string; active: boolean; display_order: number }
type AuthContextValue = { session: Session | null; currentPerson: Person | null; loading: boolean; blockedMessage: string | null; login: (username: string, pin: string) => Promise<void>; logout: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | null>(null)

async function resolveCurrentPerson(): Promise<Person> {
  const { data, error } = await supabase.rpc('get_current_person')
  if (error) throw new BackendUnavailableError()
  if (!data) throw new AccountNotConfiguredError()
  const person = mapPerson(data as CurrentPersonRow)
  if (!person.active) throw new InactiveUserError()
  return person
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null); const [currentPerson, setCurrentPerson] = useState<Person | null>(null); const [loading, setLoading] = useState(true); const [blockedMessage, setBlockedMessage] = useState<string | null>(null)
  useEffect(() => { let active = true; void supabase.auth.getSession().then(async ({ data }) => { if (!active) return; const existing = data.session; setSession(existing); if (existing) { try { setCurrentPerson(await resolveCurrentPerson()) } catch (error) { setBlockedMessage(error instanceof Error ? error.message : new BackendUnavailableError().message) } } setLoading(false) }); const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => { if (!active) return; setSession(nextSession); if (!nextSession) { setCurrentPerson(null); setBlockedMessage(null) } }); return () => { active = false; listener.subscription.unsubscribe() } }, [])
  const login = async (username: string, pin: string) => { const email = usernameToInternalEmail(username); if (!email) throw new InvalidCredentialsError(); const { data, error } = await supabase.auth.signInWithPassword({ email, password: pin }); if (error || !data.session) throw new InvalidCredentialsError(); try { const person = await resolveCurrentPerson(); setSession(data.session); setCurrentPerson(person); setBlockedMessage(null) } catch (mappingError) { await supabase.auth.signOut(); throw mappingError } }
  const logout = async () => { await supabase.auth.signOut(); setSession(null); setCurrentPerson(null); setBlockedMessage(null) }
  const value = useMemo(() => ({ session, currentPerson, loading, blockedMessage, login, logout }), [session, currentPerson, loading, blockedMessage])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Provider modules conventionally export their matching hook alongside the component.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used inside AuthProvider'); return value }
