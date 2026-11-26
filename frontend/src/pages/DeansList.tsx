import { Search } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader, Section } from '../components/PageHeader'
import { Empty, LoadState } from '../components/ui'
import { termLabel } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { DeanListTerm } from '../lib/types'
import { unwrap, useAsync } from '../lib/useAsync'

interface RosterEntry {
  student_name: string
  student_major: string
}

export default function DeansList() {
  const [params, setParams] = useSearchParams()
  const terms = useAsync(() => unwrap(supabase.rpc('dean_list_terms')) as Promise<DeanListTerm[]>, [])
  const termId = Number(params.get('term')) || terms.data?.[0]?.id
  const term = terms.data?.find((t) => t.id === termId)

  const roster = useAsync(
    () => (termId ? (unwrap(supabase.rpc('dean_list_roster', { p_dean_list_id: termId })) as Promise<RosterEntry[]>) : Promise.resolve([])),
    [termId],
  )
  const [major, setMajor] = useState('')
  const [query, setQuery] = useState('')

  // The roster arrives sorted by GPA within each major, so a student's place in
  // their major is their rank. Ranks are counted before filtering so a search
  // still shows each student's real position.
  const byMajor = useMemo(() => {
    const groups = new Map<string, { name: string; rank: number }[]>()
    const counts = new Map<string, number>()
    const needle = query.trim().toLowerCase()
    for (const s of roster.data ?? []) {
      const m = s.student_major.trim() || 'Other'
      const rank = (counts.get(m) ?? 0) + 1
      counts.set(m, rank)
      if (major && m !== major) continue
      if (needle && !s.student_name.toLowerCase().includes(needle)) continue
      groups.set(m, [...(groups.get(m) ?? []), { name: s.student_name, rank }])
    }
    return [...groups.entries()]
  }, [roster.data, major, query])

  const majors = useMemo(
    () => [...new Set((roster.data ?? []).map((s) => s.student_major.trim() || 'Other'))].sort(),
    [roster.data],
  )
  const shown = byMajor.reduce((n, [, names]) => n + names.length, 0)

  function pickTerm(id: string) {
    setMajor('')
    setParams(id ? { term: id } : {})
  }

  return (
    <>
      <PageHeader
        title="The Dean's List"
        lead="Students recognized by the Dean of the College of Business Administration for outstanding academic achievement."
      >
        {terms.data && terms.data.length > 0 && (
          <label className="inline-flex items-center gap-3 rounded-md bg-white/10 py-1 pr-1 pl-4 text-white">
            <span className="text-sm text-white/75">Term</span>
            <select
              value={termId ?? ''}
              onChange={(e) => pickTerm(e.target.value)}
              className="rounded bg-white px-3 py-2 font-display text-lg text-council focus:outline-none"
            >
              {terms.data.map((t) => (
                <option key={t.id} value={t.id}>
                  {termLabel(t.semester, t.year)}
                </option>
              ))}
            </select>
          </label>
        )}
      </PageHeader>

      <Section>
        <LoadState loading={terms.loading} error={terms.error}>
          {!term ? (
            <Empty title="No dean's lists published yet" />
          ) : (
            <>
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <p className="text-muted">
                  <span className="font-display text-2xl text-council">{term.student_count}</span> students on the{' '}
                  {termLabel(term.semester, term.year)} list
                </p>
                <label className="relative md:w-72">
                  <span className="sr-only">Find a name</span>
                  <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find a name"
                    className="field-input pl-9"
                  />
                </label>
              </div>

              {majors.length > 1 && (
                <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by major">
                  {['', ...majors].map((m) => (
                    <button
                      key={m || 'all'}
                      onClick={() => setMajor(m)}
                      aria-pressed={major === m}
                      className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                        major === m ? 'border-council bg-council text-white' : 'border-ink/15 hover:border-council hover:text-council'
                      }`}
                    >
                      {m || 'All majors'}
                    </button>
                  ))}
                </div>
              )}

              <LoadState loading={roster.loading} error={roster.error}>
                {shown === 0 ? (
                  <div className="mt-10">
                    <Empty title="No names match">Try a different spelling or clear the major filter.</Empty>
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${termId}-${major}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mt-10 space-y-12"
                    >
                      {byMajor.map(([m, names]) => (
                        <section key={m}>
                          <h2 className="flex items-baseline gap-3 border-b-2 border-council pb-2 text-2xl text-council" dir="auto">
                            {m}
                            <span className="font-sans text-sm text-muted">{names.length}</span>
                          </h2>
                          <ol className="mt-2 columns-1 gap-10 sm:columns-2 lg:columns-3" dir="auto">
                            {names.map(({ name, rank }, i) => (
                              <motion.li
                                key={rank}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: Math.min(i * 0.012, 0.4), duration: 0.3 }}
                                className="flex break-inside-avoid items-baseline gap-3 border-b border-ink/5 py-2"
                              >
                                <span className={`w-7 shrink-0 text-sm tabular-nums ${rank <= 3 ? 'font-semibold text-laurel' : 'text-muted'}`}>
                                  {rank}
                                </span>
                                {name}
                              </motion.li>
                            ))}
                          </ol>
                        </section>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                )}
              </LoadState>
            </>
          )}
        </LoadState>
      </Section>
    </>
  )
}
