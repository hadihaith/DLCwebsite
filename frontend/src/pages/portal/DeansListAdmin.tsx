import { FileUp, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { ConfirmDialog } from '../../components/Modal'
import { Button, LoadState, Notice, Select } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import type { ParseResult } from '../../lib/deanList/parse'
import { readableError } from '../../lib/errors'
import { readDeanListFile } from '../../lib/excel'
import { academicYear, currentAcademicYear, termLabel } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { DeanListTerm } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'
import { OfficerOnly } from './RequireCouncil'

const COLUMN_LABELS: Record<string, string> = {
  student_id: 'Student ID',
  student_name: 'Name',
  student_major: 'Major',
  gpa: 'GPA',
  passed_credits: 'Passed credits',
  registered_credits: 'Registered credits',
}

function Upload({ terms, onImported }: { terms: DeanListTerm[]; onImported: () => void }) {
  const [semester, setSemester] = useState<'fall' | 'spring'>('fall')
  const [year, setYear] = useState(currentAcademicYear)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ParseResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const exists = terms.some((t) => t.semester === semester && t.year === year)

  async function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null
    setFile(picked)
    setPreview(null)
    setError('')
    setDone('')
    if (!picked) return
    setBusy(true)
    try {
      setPreview(await readDeanListFile(picked))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!preview) return
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('import_dean_list', {
      p_semester: semester,
      p_year: year,
      p_students: preview.rows,
      p_replace: exists,
    })
    setBusy(false)
    if (error) return setError(readableError(error))
    setDone(`Saved ${data} students to the ${termLabel(semester, year)} dean's list.`)
    setPreview(null)
    setFile(null)
    onImported()
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-ink/10 bg-white p-6">
      <h2 className="text-2xl text-council">Upload a dean's list</h2>
      <p className="mt-1 text-sm text-muted">
        Use the Excel file (.xlsx) from the college. The table can sit below a title; columns are matched by their Arabic or English names.
      </p>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Select label="Semester" value={semester} onChange={(e) => setSemester(e.target.value as 'fall' | 'spring')}>
          <option value="fall">Fall</option>
          <option value="spring">Spring</option>
        </Select>
        <Select label="Academic year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {Array.from({ length: currentAcademicYear() - 2004 }, (_, i) => currentAcademicYear() + 1 - i).map((y) => (
            <option key={y} value={y}>
              {academicYear(y)}
            </option>
          ))}
        </Select>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Excel file</span>
          <span className="field-input flex cursor-pointer items-center gap-2 truncate text-muted hover:border-council">
            <FileUp className="size-4 shrink-0 text-council" />
            <span className="truncate">{file?.name ?? 'Choose .xlsx file'}</span>
            <input type="file" accept=".xlsx" onChange={pickFile} className="sr-only" />
          </span>
        </label>
      </div>

      <AnimatePresence>
        {preview && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-6 rounded-md bg-council-soft p-4 text-sm">
              <p>
                <span className="font-display text-2xl text-council">{preview.rows.length}</span> students found, table starts on row{' '}
                {preview.headerRow + 1}
                {preview.skipped > 0 && `, ${preview.skipped} non-student rows ignored`}.
              </p>
              <p className="mt-2 text-muted">
                Columns matched:{' '}
                {Object.entries(COLUMN_LABELS)
                  .map(([key, label]) => `${label} ${preview.columns[key as keyof ParseResult['columns']] ? '✓' : '✗'}`)
                  .join(', ')}
              </p>
              <ol className="mt-3 space-y-1" dir="rtl">
                {preview.rows.slice(0, 5).map((r) => (
                  <li key={r.student_id} className="flex justify-between gap-4">
                    <span>{r.student_name}</span>
                    <span className="text-muted">
                      {r.student_major}, GPA {r.gpa.toFixed(2)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            {exists && (
              <div className="mt-4">
                <Notice tone="info">A {termLabel(semester, year)} list already exists. Saving will replace it.</Notice>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-4 space-y-4">
        <Notice tone="error">{error}</Notice>
        <Notice tone="success">{done}</Notice>
        <Button type="submit" busy={busy} disabled={!preview}>
          {exists ? `Replace ${termLabel(semester, year)} list` : `Save ${termLabel(semester, year)} list`}
        </Button>
      </div>
    </form>
  )
}

export default function DeansListAdmin() {
  const { isOfficer } = useAuth()
  const { data, error, loading, reload } = useAsync(() => unwrap(supabase.rpc('dean_list_terms')) as Promise<DeanListTerm[]>, [])
  const [confirm, setConfirm] = useState<DeanListTerm | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  async function remove() {
    if (!confirm) return
    setBusy(true)
    const { error } = await supabase.from('dean_lists').delete().eq('id', confirm.id)
    setBusy(false)
    setConfirm(null)
    if (error) return setActionError(readableError(error))
    reload()
  }

  return (
    <OfficerOnly allowed={isOfficer}>
      <PortalHeading title="Dean's lists" lead="Upload each semester's list. It appears on the public Dean's List page right away." />
      <LoadState loading={loading} error={error}>
        <Upload terms={data ?? []} onImported={reload} />
        <h2 className="mt-12 text-2xl text-council">Published lists</h2>
        <Notice tone="error">{actionError}</Notice>
        <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
          {data?.map((t) => (
            <li key={t.id} className="flex items-center justify-between py-3">
              <span>
                <span className="font-display text-lg">{termLabel(t.semester, t.year)}</span>
                <span className="ml-3 text-sm text-muted">{t.student_count} students</span>
              </span>
              <button onClick={() => setConfirm(t)} className="p-1 text-muted hover:text-danger" aria-label={`Delete ${termLabel(t.semester, t.year)}`}>
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </LoadState>
      <ConfirmDialog
        open={confirm !== null}
        title={`Delete the ${confirm ? termLabel(confirm.semester, confirm.year) : ''} list?`}
        message={`All ${confirm?.student_count ?? 0} students on this list will be removed from the site and from student search. You can upload the file again later.`}
        confirmLabel="Delete list"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </OfficerOnly>
  )
}
