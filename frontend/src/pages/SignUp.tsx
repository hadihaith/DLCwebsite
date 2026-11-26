import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Button, Field, Notice } from '../components/ui'
import { useAuth } from '../lib/auth'
import { readableError } from '../lib/errors'
import { callManageMembers } from '../lib/members'
import { asset } from '../lib/assets'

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
    if (password !== form.get('confirm')) return setError('The two passwords do not match.')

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
    <div className="grid min-h-[calc(100svh-4rem)] md:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-council md:block">
        <div aria-hidden className="hatch absolute inset-0 opacity-20 [--hatch-color:white]" />
        <img src={asset('brand/dlc-white.png')} alt="" className="absolute top-1/2 left-1/2 w-40 -translate-x-1/2 -translate-y-1/2 opacity-90" />
      </div>
      <div className="flex items-center justify-center px-5 py-16">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <h1 className="text-4xl text-council">Request a member account</h1>
          <p className="text-muted">
            For council members. Your account opens the portal once the council president approves it.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First name" name="first_name" autoComplete="given-name" required maxLength={60} />
            <Field label="Last name" name="last_name" autoComplete="family-name" required maxLength={60} />
          </div>
          <Field
            label="Username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            required
            pattern="[a-zA-Z0-9._\-]{3,40}"
            hint="Letters, numbers, dots, dashes or underscores. You sign in with this."
          />
          <Field label="Password" name="password" type="password" autoComplete="new-password" required minLength={8} hint="At least 8 characters." />
          <Field label="Confirm password" name="confirm" type="password" autoComplete="new-password" required minLength={8} />
          <Notice tone="error">{error}</Notice>
          <Button type="submit" busy={busy} className="w-full py-3">
            Request account
          </Button>
          <p className="text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/login" className="text-council underline">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
