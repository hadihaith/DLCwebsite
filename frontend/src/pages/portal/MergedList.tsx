import { Download } from 'lucide-react'
import { useState } from 'react'
import { Button, Empty, LoadState, Notice } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { readableError } from '../../lib/errors'
import { academicYear } from '../../lib/format'
import { exportMergedList } from '../../lib/excel'
import { supabase } from '../../lib/supabase'
import type { DeanListTerm, MergedDeanListRow } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'
import { OfficerOnly } from './RequireCouncil'

const show = (value: number | null, digits = 0) => (value === null ? '–' : Number(value).toFixed(digits))

export default function MergedList() {
  const { isPresident } = useAuth()
  const terms = useAsync(() => unwrap(supabase.rpc('dean_list_terms')) as Promise<DeanListTerm[]>, [])
  const years = [...new Set((terms.data ?? []).map((t) => t.year))]
  const [year, setYear] = useState<number | null>(null)
  const activeYear = year ?? years[0] ?? null

  const rows = useAsync(
    () =>
      activeYear
        ? (unwrap(supabase.rpc('merged_dean_list', { p_year: activeYear })) as Promise<MergedDeanListRow[]>)
        : Promise.resolve([]),
    [activeYear],
  )
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  async function download() {
    if (!activeYear || !rows.data) return
    setExporting(true)
    setExportError('')
    try {
      await exportMergedList(activeYear, rows.data)
    } catch (err) {
      setExportError(readableError(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <OfficerOnly allowed={isPresident}>
      <PortalHeading
        title="Merged dean's list"
        lead="Fall and spring lists of one academic year side by side, one row per student."
        actions={
          <>
            <select
              aria-label="Academic year"
              value={activeYear ?? ''}
              onChange={(e) => setYear(Number(e.target.value))}
              className="field-input w-auto"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {academicYear(y)}
                </option>
              ))}
            </select>
            <Button onClick={download} busy={exporting} disabled={!rows.data?.length}>
              <Download className="size-4" /> Download Excel
            </Button>
          </>
        }
      />
      <Notice tone="error">{exportError}</Notice>
      <LoadState loading={terms.loading || rows.loading} error={terms.error ?? rows.error}>
        {!rows.data?.length ? (
          <Empty title="No dean's lists for this year" />
        ) : (
          <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
            <table className="w-full min-w-[48rem] text-sm">
              <thead className="border-b border-ink/10 text-left text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Student</th>
                  <th className="px-4 py-3 font-medium">Major</th>
                  <th className="px-4 py-3 text-right font-medium">GPA fall</th>
                  <th className="px-4 py-3 text-right font-medium">GPA spring</th>
                  <th className="px-4 py-3 text-right font-medium">Credits fall</th>
                  <th className="px-4 py-3 text-right font-medium">Credits spring</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {rows.data.map((r) => (
                  <tr key={r.student_id}>
                    <td className="px-4 py-2.5">
                      <span className="block" dir="rtl">{r.student_name}</span>
                      <span className="text-muted">{r.student_id}</span>
                    </td>
                    <td className="px-4 py-2.5" dir="rtl">{r.student_major}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{show(r.gpa_fall, 2)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{show(r.gpa_spring, 2)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{show(r.credits_fall)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{show(r.credits_spring)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </LoadState>
    </OfficerOnly>
  )
}
