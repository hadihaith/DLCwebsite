import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { Button, Field, Notice, PasswordField } from '../components/ui'
import { useAuth } from '../lib/auth'
import { readableError } from '../lib/errors'
import { callManageMembers } from '../lib/members'

export default function SignUp() {
  const { session, signIn } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (session) return <Navigate to="/login" replace />

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const username = String(form.get('username')).trim()
    const password = String(form.get('password'))
    setBusy(true)
    setError('')
    try {
      await callManageMembers({
        action: 'register',
        username,
        password,
        first_name: String(form.get('first_name')).trim(),
        last_name: String(form.get('last_name')).trim(),
      })
    } catch (err) {
      setBusy(false)
      return setError(readableError(err))
    }
    const message = await signIn(username, password)
    setBusy(false)
    if (message) setError(message)
  }

  return (
    <AuthShell title="Request an account" lead="For council members. The portal opens once the council president approves your request.">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" name="first_name" autoComplete="given-name" required maxLength={60} autoFocus />
          <Field label="Last name" name="last_name" autoComplete="family-name" required maxLength={60} />
        </div>
        <Field
          label="Username"
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          pattern="[a-zA-Z0-9._\-]{3,40}"
          hint="Letters, numbers, dots, dashes or underscores. You sign in with this."
        />
        <PasswordField label="Password" name="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." />
        <Notice tone="error">{error}</Notice>
        <Button type="submit" busy={busy} className="w-full py-3">
          Send request
        </Button>
      </form>
      <p className="mt-8 border-t border-ink/10 pt-6 text-sm text-muted">
        Already approved?{' '}
        <Link to="/login" className="font-medium text-council hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
