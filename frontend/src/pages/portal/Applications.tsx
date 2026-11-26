import { Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { ConfirmDialog } from '../../components/Modal'
import { Button, Empty, LoadState, Notice } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { majorName, MEMBERSHIP_RULES } from '../../lib/council'
import { readableError } from '../../lib/errors'
import { formatDate } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { MembershipApplication } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'

function shortfalls(app: MembershipApplication) {
  const reasons: string[] = []
  if (app.gpa < MEMBERSHIP_RULES.minGpa) reasons.push(`GPA ${app.gpa} is below ${MEMBERSHIP_RULES.minGpa}`)
  if (app.passed_credits < MEMBERSHIP_RULES.minCredits) reasons.push(`${app.passed_credits} credits, needs ${MEMBERSHIP_RULES.minCredits}`)
  return reasons
}

const byStrength = (a: MembershipApplication, b: MembershipApplication) =>
  b.gpa - a.gpa || b.passed_credits - a.passed_credits || a.submitted_at.localeCompare(b.submitted_at)

export default function Applications() {
  const { isOfficer } = useAuth()
  const { data, error, loading, reload } = useAsync(
    () => unwrap(supabase.from('membership_applications').select('*')) as Promise<MembershipApplication[]>,
    [],
  )
  const [confirm, setConfirm] = useState<MembershipApplication | 'all' | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const [eligible, ineligible] = useMemo(() => {
    const apps = data ?? []
    return [apps.filter((a) => shortfalls(a).length === 0).sort(byStrength), apps.filter((a) => shortfalls(a).length > 0).sort(byStrength)]
  }, [data])

  async function remove() {
    if (!confirm) return
    setBusy(true)
    const query = supabase.from('membership_applications').delete()
    const { error } = confirm === 'all' ? await query.gte('id', 0) : await query.eq('id', confirm.id)
    setBusy(false)
    setConfirm(null)
    if (error) return setActionError(readableError(error))
    reload()
  }

  const table = (apps: MembershipApplication[], meets: boolean) => (
    <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <thead className="border-b border-ink/10 text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Applicant</th>
            <th className="px-4 py-3 font-medium">Major</th>
            <th className="px-4 py-3 text-right font-medium">GPA</th>
            <th className="px-4 py-3 text-right font-medium">Credits</th>
            <th className="px-4 py-3 font-medium">Contact</th>
            <th className="px-4 py-3 font-medium">{meets ? 'Submitted' : 'Does not meet'}</th>
            {isOfficer && <th className="px-4 py-3" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/5">
          <AnimatePresence initial={false}>
            {apps.map((app) => (
              <motion.tr key={app.id} layout exit={{ opacity: 0 }} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{app.name}</p>
                  <p className="text-muted">{app.student_id}</p>
                  {app.notes && <p className="mt-1 max-w-xs text-muted italic" dir="auto">{app.notes}</p>}
                </td>
                <td className="px-4 py-3">{majorName(app.major)}</td>
                <td className={`px-4 py-3 text-right tabular-nums ${app.gpa < MEMBERSHIP_RULES.minGpa ? 'text-danger' : ''}`}>{app.gpa.toFixed(2)}</td>
                <td className={`px-4 py-3 text-right tabular-nums ${app.passed_credits < MEMBERSHIP_RULES.minCredits ? 'text-danger' : ''}`}>
                  {app.passed_credits}
                </td>
                <td className="px-4 py-3">
                  <a href={`tel:${app.phone}`} className="block hover:text-council">{app.phone}</a>
                  <a href={`mailto:${app.email}`} className="block text-muted hover:text-council">{app.email}</a>
                </td>
                <td className="px-4 py-3 text-muted">{meets ? formatDate(app.submitted_at) : shortfalls(app).join('; ')}</td>
                {isOfficer && (
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => setConfirm(app)} className="text-muted hover:text-danger" aria-label={`Delete ${app.name}'s application`}>
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                )}
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  )

  return (
    <>
      <PortalHeading
        title="Membership applications"
        lead={`Applicants who meet the GPA (${MEMBERSHIP_RULES.minGpa}) and credit (${MEMBERSHIP_RULES.minCredits}) requirements come first, strongest first.`}
        actions={
          isOfficer && (data?.length ?? 0) > 0 && (
            <Button variant="danger" onClick={() => setConfirm('all')}>
              Delete all applications
            </Button>
          )
        }
      />
      <Notice tone="error">{actionError}</Notice>
      <LoadState loading={loading} error={error}>
        {data?.length === 0 ? (
          <Empty title="No applications yet">They appear here as soon as students apply.</Empty>
        ) : (
          <div className="space-y-12">
            <section>
              <h2 className="mb-4 text-2xl text-council">Meets requirements ({eligible.length})</h2>
              {eligible.length ? table(eligible, true) : <p className="text-muted">None yet.</p>}
            </section>
            {ineligible.length > 0 && (
              <section>
                <h2 className="mb-4 text-2xl text-muted">Does not meet requirements ({ineligible.length})</h2>
                {table(ineligible, false)}
              </section>
            )}
          </div>
        )}
      </LoadState>
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'all' ? 'Delete every application?' : 'Delete this application?'}
        message={
          confirm === 'all'
            ? `All ${data?.length ?? 0} applications will be permanently removed. Do this only when the review round is over.`
            : `${confirm?.name ?? 'This'}'s application will be permanently removed.`
        }
        confirmLabel={confirm === 'all' ? 'Delete all' : 'Delete'}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}
