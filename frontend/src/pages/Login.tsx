import { Hourglass } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Button, Field, Notice } from '../components/ui'
import { useAuth } from '../lib/auth'
import { asset } from '../lib/assets'

function AccountStatus() {
  const { profile, isPending, signOut } = useAuth()
  return (
    <div className="w-full max-w-sm space-y-5">
      {isPending ? (
        <>
          <Hourglass className="size-10 text-laurel" />
          <h1 className="text-4xl text-council">Waiting for approval</h1>
          <p className="text-muted">
            Thanks, {profile?.first_name}. Your account request is with the council president. Once it is approved, sign in again
            and the portal will open.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-4xl text-council">Account not active</h1>
          <p className="text-muted">This account is no longer active on the council. Ask the president if you need access again.</p>
        </>
      )}
      <Button variant="secondary" onClick={signOut} className="w-full">
        Sign out
      </Button>
    </div>
  )
}

export default function Login() {
  const { signIn, session, isCouncil, loading } = useAuth()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = (location.state as { from?: string } | null)?.from ?? '/portal'

  if (!loading && session && isCouncil) return <Navigate to={next} replace />

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const message = await signIn(String(form.get('username')), String(form.get('password')))
    setBusy(false)
    if (message) setError(message)
  }

  return (
    <div className="grid min-h-[calc(100svh-4rem)] md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-council md:block">
        <div aria-hidden className="hatch absolute inset-0 opacity-20 [--hatch-color:white]" />
        <img src={asset('brand/dlc-white.png')} alt="" className="absolute top-1/2 left-1/2 w-40 -translate-x-1/2 -translate-y-1/2 opacity-90" />
      </div>
      <div className="flex items-center justify-center px-5 py-16">
        {session && !loading ? (
          <AccountStatus />
        ) : (
          <form onSubmit={submit} className="w-full max-w-sm space-y-5">
            <h1 className="text-4xl text-council">Member sign in</h1>
            <p className="text-muted">For council members.</p>
            <Field label="Username" name="username" autoComplete="username" required autoCapitalize="none" />
            <Field label="Password" name="password" type="password" autoComplete="current-password" required />
            <Notice tone="error">{error}</Notice>
            <Button type="submit" busy={busy} className="w-full py-3">
              Sign in
            </Button>
            <p className="text-center text-sm text-muted">
              New to the council?{' '}
              <Link to="/signup" className="text-council underline">
                Request an account
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}
