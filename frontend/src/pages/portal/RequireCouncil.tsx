import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Spinner } from '../../components/ui'
import { useAuth } from '../../lib/auth'

export function RequireCouncil({ children }: { children: ReactNode }) {
  const { loading, isCouncil } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex justify-center py-24 text-council">
        <Spinner className="size-6" />
      </div>
    )
  }
  if (!isCouncil) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

export function OfficerOnly({ allowed, children }: { allowed: boolean; children: ReactNode }) {
  if (allowed) return <>{children}</>
  return (
    <div className="rounded-lg border border-dashed border-ink/15 px-6 py-12 text-center">
      <p className="font-display text-xl">This page is for council officers</p>
      <p className="mt-2 text-sm text-muted">Ask the president if you need access.</p>
    </div>
  )
}
