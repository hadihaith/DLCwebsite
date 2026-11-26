import type { Session } from '@supabase/supabase-js'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { MEMBER_EMAIL_DOMAIN, supabase } from './supabase'
import type { Profile } from './types'

interface Permissions {
  isCouncil: boolean
  isOfficer: boolean
  isPresident: boolean
  isAdmin: boolean
}

interface AuthState extends Permissions {
  session: Session | null
  profile: Profile | null
  loading: boolean
  // Signed in, but the president has not approved the account yet.
  isPending: boolean
  signIn: (username: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

// Mirrors is_council / is_officer / is_president in the database. These only
// decide what the interface shows; the database enforces the real rules.
function permissionsFor(profile: Profile | null): Permissions {
  const admin = Boolean(profile?.is_admin)
  const role = profile?.is_member ? profile.role : null
  return {
    isCouncil: admin || Boolean(profile?.is_member),
    isOfficer: admin || role === 'PRESIDENT' || role === 'VICE_PRESIDENT' || role === 'SECRETARY',
    isPresident: admin || role === 'PRESIDENT',
    isAdmin: admin,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // undefined until Supabase has restored any saved session.
  const [session, setSession] = useState<Session | null>()
  const [loaded, setLoaded] = useState<{ userId: string; profile: Profile | null } | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle<Profile>()
      .then(({ data }) => {
        if (!cancelled) setLoaded({ userId, profile: data })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const profile = userId && loaded?.userId === userId ? loaded.profile : null
  const loading = session === undefined || (Boolean(userId) && loaded?.userId !== userId)

  async function signIn(username: string, password: string) {
    const email = `${username.trim().toLowerCase()}@${MEMBER_EMAIL_DOMAIN}`
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (!error) return null
    return error.message.includes('Invalid login') ? 'That username and password do not match.' : error.message
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        session: session ?? null,
        profile,
        loading,
        isPending: Boolean(profile && !profile.is_admin && !profile.is_member && !profile.approved_at),
        signIn,
        signOut,
        ...permissionsFor(profile),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
