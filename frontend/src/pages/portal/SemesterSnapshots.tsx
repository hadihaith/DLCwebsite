import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ConfirmDialog } from '../../components/Modal'
import { Button, LoadState, Notice } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { readableError } from '../../lib/errors'
import { formatDate, formatDateTime, termLabel } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { MemberSnapshot } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'

type SnapshotWithCount = MemberSnapshot & { member_snapshot_entries: { count: number }[] }

interface Semester {
  semester: 'fall' | 'spring'
  start_year: number
  ends_at: string
}

async function load() {
  const [semester, snapshots] = await Promise.all([
    unwrap(supabase.rpc('semester_at')) as Promise<Semester[]>,
    unwrap(supabase.from('member_snapshots').select('*, member_snapshot_entries(count)')) as Promise<SnapshotWithCount[]>,
  ])
  snapshots.sort((a, b) => b.start_year - a.start_year || Number(b.semester === 'spring') - Number(a.semester === 'spring'))
  return { current: semester[0] ?? null, snapshots }
}

export function SemesterSnapshots() {
  const { isPresident } = useAuth()
  const { data, error, loading, reload } = useAsync(load, [])
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [confirm, setConfirm] = useState<SnapshotWithCount | null>(null)

  const current = data?.current
  const currentSnapshot = current && data?.snapshots.find((s) => s.semester === current.semester && s.start_year === current.start_year)
  const windowStart = current && new Date(new Date(current.ends_at).getTime() - 14 * 24 * 60 * 60 * 1000).toISOString()

  async function saveNow() {
    setBusy(true)
    setStatus(null)
    const { data: saved, error } = await supabase.rpc('save_member_snapshot')
    setBusy(false)
    if (error) return setStatus({ tone: 'error', text: readableError(error) })
    setStatus({ tone: 'success', text: `Saved ${saved} members for ${termLabel(current!.semester, current!.start_year)}.` })
    reload()
  }

  async function remove() {
    if (!confirm) return
    setBusy(true)
    const { error } = await supabase.from('member_snapshots').delete().eq('id', confirm.id)
    setBusy(false)
    setConfirm(null)
    if (error) return setStatus({ tone: 'error', text: readableError(error) })
    reload()
  }

  return (
    <section className="mt-14">
      <h2 className="text-2xl text-council">Semester member lists</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Near the end of every semester, the names and roles of active members are saved automatically at a random moment in the
        last two weeks. Saved lists appear on the public{' '}
        <Link to="/members" className="text-council underline">
          members page
        </Link>{' '}
        under each semester.
      </p>
      <LoadState loading={loading} error={error}>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink/10 bg-white p-5">
          <p className="text-sm">
            {!current ? (
              'No semester is in session. The next list is saved near the end of the fall semester.'
            ) : currentSnapshot?.taken_at ? (
              <>
                <span className="font-display text-lg text-council">{termLabel(current.semester, current.start_year)}</span> was saved on{' '}
                {formatDateTime(currentSnapshot.taken_at)}.
              </>
            ) : currentSnapshot ? (
              <>
                <span className="font-display text-lg text-council">{termLabel(current.semester, current.start_year)}</span> will be saved
                on {formatDateTime(currentSnapshot.planned_at)}.
              </>
            ) : (
              <>
                <span className="font-display text-lg text-council">{termLabel(current.semester, current.start_year)}</span> will be saved
                between {formatDate(windowStart!)} and {formatDate(current.ends_at)}.
              </>
            )}
          </p>
          {isPresident && current && (
            <Button variant="secondary" busy={busy} onClick={saveNow}>
              {currentSnapshot?.taken_at ? 'Save again with current members' : 'Save now'}
            </Button>
          )}
        </div>
        {status && (
          <div className="mt-4">
            <Notice tone={status.tone}>{status.text}</Notice>
          </div>
        )}
        {data && data.snapshots.some((s) => s.taken_at) && (
          <ul className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
            {data.snapshots
              .filter((s) => s.taken_at)
              .map((s) => (
                <li key={s.id} className="flex items-center justify-between py-3">
                  <Link to={`/members?semester=${s.id}`} className="hover:text-council">
                    <span className="font-display text-lg">{termLabel(s.semester, s.start_year)}</span>
                    <span className="ml-3 text-sm text-muted">
                      {s.member_snapshot_entries[0]?.count ?? 0} members, saved {formatDate(s.taken_at!)}
                    </span>
                  </Link>
                  {isPresident && (
                    <button onClick={() => setConfirm(s)} className="p-1 text-muted hover:text-danger" aria-label={`Delete ${termLabel(s.semester, s.start_year)}`}>
                      <Trash2 className="size-4" />
                    </button>
                  )}
                </li>
              ))}
          </ul>
        )}
      </LoadState>
      <ConfirmDialog
        open={confirm !== null}
        title={`Delete the ${confirm ? termLabel(confirm.semester, confirm.start_year) : ''} list?`}
        message="The saved list disappears from the members page. Lists for past semesters cannot be recreated."
        confirmLabel="Delete list"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </section>
  )
}
