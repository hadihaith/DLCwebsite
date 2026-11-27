import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { Button, Field, Notice, PasswordField } from '../components/ui'
import { useAuth } from '../lib/auth'

function AccountStatus() {
  const { profile, isPending, signOut } = useAuth()
  return (
    <AuthShell
      title={isPending ? 'Waiting for approval' : 'Account not active'}
      lead={
        isPending
          ? `Thanks, ${profile?.first_name}. Your request is with the council president. Once it is approved, sign in again and the portal will open.`
          : 'This account is no longer active on the council. Ask the president if you need access again.'
      }
    >
      {isPending && (
        <ol className="mb-8 space-y-3 border-l-2 border-council/15 pl-5 text-sm">
          <li className="text-muted">
            <span className="font-medium text-ink">Request sent</span> as {profile?.username}
          </li>
          <li className="font-medium text-council">President reviews it</li>
          <li className="text-muted">Portal opens at your next sign-in</li>
        </ol>
      )}
      <Button variant="secondary" onClick={signOut} className="w-full py-3">
        Sign out
      </Button>
    </AuthShell>
  )
}

export default function Login() {
  const { signIn, session, isCouncil, loading } = useAuth()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const next = (location.state as { from?: string } | null)?.from ?? '/portal'

  if (!loading && session && isCouncil) return <Navigate to={next} replace />
  if (!loading && session) return <AccountStatus />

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
    <AuthShell title="Sign in" lead="Council members sign in with the username they requested.">
      <form onSubmit={submit} className="space-y-5">
        <Field label="Username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required autoFocus />
        <PasswordField label="Password" name="password" autoComplete="current-password" required />
        <Notice tone="error">{error}</Notice>
        <Button type="submit" busy={busy} className="w-full py-3">
          Sign in
        </Button>
      </form>
      <p className="mt-8 border-t border-ink/10 pt-6 text-sm text-muted">
        Joined the council but have no account?{' '}
        <Link to="/signup" className="font-medium text-council hover:underline">
          Request one
        </Link>
      </p>
    </AuthShell>
  )
}
