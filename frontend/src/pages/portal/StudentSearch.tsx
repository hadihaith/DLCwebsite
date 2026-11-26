import { Search } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState, type FormEvent } from 'react'
import { Button, Empty, Notice } from '../../components/ui'
import { readableError } from '../../lib/errors'
import { termLabel } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { StudentRanking } from '../../lib/types'
import { PortalHeading } from './PortalHeading'

function Rank({ rank, total, label }: { rank: number; total: number; label: string }) {
  const top = Math.max(1, Math.round((rank / total) * 100))
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="font-display text-2xl text-council">
        {rank}
        <span className="text-base text-muted"> of {total}</span>
      </p>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
        <motion.div
          className="h-full rounded-full bg-council"
          initial={{ width: 0 }}
          animate={{ width: `${100 - top + 1}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
      <p className="mt-1 text-xs text-muted">Top {top}%</p>
    </div>
  )
}

export default function StudentSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<StudentRanking[] | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function search(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    setSelected(null)
    const { data, error } = await supabase.rpc('student_rankings', { p_query: query })
    setBusy(false)
    if (error) return setError(readableError(error))
    setResults(data as StudentRanking[])
  }

  const students = useMemo(() => {
    const map = new Map<string, StudentRanking[]>()
    for (const r of results ?? []) map.set(r.student_id, [...(map.get(r.student_id) ?? []), r])
    return [...map.entries()]
  }, [results])

  const shown = students.length === 1 ? students[0] : students.find(([id]) => id === selected)

  return (
    <>
      <PortalHeading title="Student search" lead="Find a student by ID or name to see where they ranked on every dean's list they appeared on." />
      <form onSubmit={search} className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Student ID or name</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Student ID or name, in Arabic"
            className="field-input pl-9"
            dir="auto"
            minLength={2}
            required
          />
        </label>
        <Button type="submit" busy={busy}>
          Search
        </Button>
      </form>
      <div className="mt-4">
        <Notice tone="error">{error}</Notice>
      </div>

      {results && students.length === 0 && (
        <div className="mt-8">
          <Empty title="No matches">The student has not appeared on any uploaded dean's list, or the spelling differs.</Empty>
        </div>
      )}

      {students.length > 1 && (
        <div className="mt-8">
          <p className="text-sm text-muted">{students.length} students match. Pick one:</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {students.map(([id, rows]) => (
              <li key={id}>
                <button
                  onClick={() => setSelected(id)}
                  className={`rounded-md border px-4 py-2 text-right transition-colors ${
                    selected === id ? 'border-council bg-council text-white' : 'border-ink/15 bg-white hover:border-council'
                  }`}
                  dir="rtl"
                >
                  <span className="block">{rows[0].student_name}</span>
                  <span className={`text-xs ${selected === id ? 'text-white/70' : 'text-muted'}`}>
                    {id}, {rows.length} {rows.length === 1 ? 'list' : 'lists'}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <AnimatePresence mode="wait">
        {shown && (
          <motion.section key={shown[0]} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-10">
            <h2 className="text-3xl text-council" dir="rtl">
              {shown[1][0].student_name}
            </h2>
            <p className="mt-1 text-muted">
              {shown[0]}, on {shown[1].length} {shown[1].length === 1 ? "dean's list" : "dean's lists"}
            </p>
            <ul className="mt-6 grid gap-4 md:grid-cols-2">
              {shown[1].map((r) => (
                <li key={`${r.semester}-${r.year}`} className="rounded-lg border border-ink/10 bg-white p-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="font-display text-xl">{termLabel(r.semester, r.year)}</p>
                    <p className="text-sm text-muted" dir="rtl">
                      {r.student_major}
                    </p>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-6">
                    <Rank rank={r.overall_rank} total={r.overall_total} label="Overall" />
                    <Rank rank={r.major_rank} total={r.major_total} label="Within major" />
                  </div>
                  {r.gpa !== null && (
                    <p className="mt-4 border-t border-ink/10 pt-3 text-sm text-muted">
                      GPA {Number(r.gpa).toFixed(2)}, {r.passed_credits} credits passed
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  )
}
