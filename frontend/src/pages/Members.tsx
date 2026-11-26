import { AnimatePresence, motion } from 'motion/react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader, Section } from '../components/PageHeader'
import { Empty, LoadState } from '../components/ui'
import { ROLE_LABELS } from '../lib/council'
import { formatDate, termLabel } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { CouncilRole, MemberSnapshot } from '../lib/types'
import { unwrap, useAsync } from '../lib/useAsync'

interface ListedMember {
  first_name: string
  last_name: string
  role: CouncilRole
}

const newestFirst = (a: MemberSnapshot, b: MemberSnapshot) =>
  b.start_year - a.start_year || Number(b.semester === 'spring') - Number(a.semester === 'spring')

function Roster({ members }: { members: ListedMember[] }) {
  const leaders = members.filter((m) => m.role !== 'MEMBER')
  const rest = members.filter((m) => m.role === 'MEMBER')
  return (
    <>
      {leaders.length > 0 && (
        <ul className="divide-y divide-council/15 border-y-2 border-council">
          {leaders.map((m) => (
            <li key={`${m.first_name}-${m.last_name}-${m.role}`} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:items-baseline">
              <span className="text-laurel">{ROLE_LABELS[m.role]}</span>
              <span className="font-display text-3xl text-council">
                {m.first_name} {m.last_name}
              </span>
            </li>
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <>
          <h2 className="mt-14 text-2xl text-council">Members</h2>
          <ul className="mt-5 columns-1 gap-10 sm:columns-2 lg:columns-3">
            {rest.map((m) => (
              <li key={`${m.first_name}-${m.last_name}`} className="break-inside-avoid border-b border-ink/10 py-3 text-lg">
                {m.first_name} {m.last_name}
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}

export default function Members() {
  const [params, setParams] = useSearchParams()
  const snapshotId = Number(params.get('semester')) || null

  const snapshots = useAsync(
    () => unwrap(supabase.from('member_snapshots').select('*').not('taken_at', 'is', null)) as Promise<MemberSnapshot[]>,
    [],
  )
  const saved = [...(snapshots.data ?? [])].sort(newestFirst)
  const selected = saved.find((s) => s.id === snapshotId)

  const members = useAsync(
    () =>
      (snapshotId
        ? unwrap(supabase.from('member_snapshot_entries').select('first_name, last_name, role').eq('snapshot_id', snapshotId).order('role').order('first_name'))
        : unwrap(supabase.rpc('council_members'))) as Promise<ListedMember[]>,
    [snapshotId],
  )

  return (
    <>
      <PageHeader
        title="The council"
        lead={
          selected
            ? `Officers and members in ${termLabel(selected.semester, selected.start_year)}, as recorded on ${formatDate(selected.taken_at!)}.`
            : "This semester's officers and members of the Dean's List Council."
        }
      >
        {saved.length > 0 && (
          <label className="inline-flex items-center gap-3 rounded-md bg-white/10 py-1 pr-1 pl-4 text-white">
            <span className="text-sm text-white/75">Semester</span>
            <select
              value={snapshotId ?? ''}
              onChange={(e) => setParams(e.target.value ? { semester: e.target.value } : {})}
              className="rounded bg-white px-3 py-2 font-display text-lg text-council focus:outline-none"
            >
              <option value="">Current council</option>
              {saved.map((s) => (
                <option key={s.id} value={s.id}>
                  {termLabel(s.semester, s.start_year)}
                </option>
              ))}
            </select>
          </label>
        )}
      </PageHeader>
      <Section>
        <LoadState loading={members.loading} error={members.error}>
          {(members.data ?? []).length === 0 ? (
            <Empty title={snapshotId ? 'No members were recorded for this semester' : 'No members listed yet'} />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div key={snapshotId ?? 'current'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                <Roster members={members.data ?? []} />
              </motion.div>
            </AnimatePresence>
          )}
        </LoadState>
      </Section>
    </>
  )
}
