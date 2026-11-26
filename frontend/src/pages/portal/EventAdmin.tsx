import { Download, Expand, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import QRCode from 'qrcode'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EventForm, type EventInput } from '../../components/EventForm'
import { ConfirmDialog, Modal } from '../../components/Modal'
import { Button, Empty, Field, LoadState, Notice } from '../../components/ui'
import { readableError } from '../../lib/errors'
import { exportAttendanceBySection } from '../../lib/excel'
import { formatEventWindow } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { Attendance, CouncilEvent, EventSection } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'

interface EventBundle {
  event: CouncilEvent
  links: { start_token: string; end_token: string } | null
  sections: EventSection[]
  attendance: Attendance[]
}

async function loadBundle(id: number): Promise<EventBundle | null> {
  const [event, links, sections, attendance] = await Promise.all([
    unwrap(supabase.from('events').select('*').eq('id', id).maybeSingle()) as Promise<CouncilEvent | null>,
    unwrap(supabase.from('event_check_in_links').select('start_token, end_token').eq('event_id', id).maybeSingle()) as Promise<EventBundle['links']>,
    unwrap(supabase.from('event_sections').select('*').eq('event_id', id).order('section_code')) as Promise<EventSection[]>,
    unwrap(supabase.from('attendance').select('*, attendance_sections(section_id)').eq('event_id', id).order('student_name')) as Promise<Attendance[]>,
  ])
  return event ? { event, links, sections, attendance } : null
}

const TABS = ['Attendance', 'Check-in codes', 'Class sections', 'Details'] as const
type Tab = (typeof TABS)[number]

function QrCard({ label, help, url }: { label: string; help: string; url: string }) {
  const [image, setImage] = useState('')
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    QRCode.toDataURL(url, { width: 900, margin: 2, color: { dark: '#2c1b3a', light: '#ffffff' } }).then(setImage)
  }, [url])

  return (
    <div className="rounded-lg border border-ink/10 bg-white p-5">
      <h3 className="text-2xl text-council">{label}</h3>
      <p className="mt-1 text-sm text-muted">{help}</p>
      {image && <img src={image} alt={`${label} QR code`} className="mx-auto mt-4 w-56" />}
      <p className="mt-3 text-center text-xs break-all text-muted">{url}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button variant="secondary" onClick={() => setFullscreen(true)}>
          <Expand className="size-4" /> Show on screen
        </Button>
        <a href={image} download={`${label.toLowerCase().replace(/\s+/g, '-')}-qr.png`} className="inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium text-council hover:bg-council-soft">
          <Download className="size-4" /> Download
        </a>
      </div>
      <Modal open={fullscreen} onClose={() => setFullscreen(false)} title={label} wide>
        <div className="flex size-full flex-col items-center justify-center gap-4 p-6">
          <img src={image} alt="" className="max-h-[75vh] w-auto" />
          <p className="font-display text-2xl text-council">Scan, then enter your 6-digit code</p>
        </div>
      </Modal>
    </div>
  )
}

function AttendanceTab({ bundle }: { bundle: EventBundle }) {
  const [filter, setFilter] = useState<'all' | 'start' | 'end' | 'both'>('all')
  const [exporting, setExporting] = useState(false)
  const [error, setError] = useState('')
  const { attendance, sections } = bundle
  const sectionName = useMemo(() => new Map(sections.map((s) => [s.id, s.section_code])), [sections])

  const counts = {
    all: attendance.length,
    start: attendance.filter((a) => a.present_start).length,
    end: attendance.filter((a) => a.present_end).length,
    both: attendance.filter((a) => a.present_start && a.present_end).length,
  }
  const rows = attendance.filter(
    (a) =>
      filter === 'all' ||
      (filter === 'start' && a.present_start) ||
      (filter === 'end' && a.present_end) ||
      (filter === 'both' && a.present_start && a.present_end),
  )
  const labels = { all: 'Registered', start: 'Checked in', end: 'Checked out', both: 'Stayed throughout' }

  async function exportSections() {
    setExporting(true)
    setError('')
    try {
      await exportAttendanceBySection(bundle.event, sections, attendance)
    } catch (err) {
      setError(readableError(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter attendance">
          {(Object.keys(labels) as (keyof typeof labels)[]).map((key) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={`rounded-md border px-3 py-2 text-left text-sm transition-colors ${
                filter === key ? 'border-council bg-council text-white' : 'border-ink/15 bg-white hover:border-council'
              }`}
            >
              <span className="block font-display text-xl leading-none">{counts[key]}</span>
              <span className={filter === key ? 'text-white/75' : 'text-muted'}>{labels[key]}</span>
            </button>
          ))}
        </div>
        {sections.length > 0 && (
          <Button variant="secondary" busy={exporting} onClick={exportSections}>
            <Download className="size-4" /> Excel per section
          </Button>
        )}
      </div>
      <div className="mt-4">
        <Notice tone="error">{error}</Notice>
      </div>
      {rows.length === 0 ? (
        <div className="mt-6">
          <Empty title="No one here yet">Students appear once they register on the public event page.</Empty>
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-ink/10 bg-white">
          <table className="w-full min-w-[44rem] text-sm">
            <thead className="border-b border-ink/10 text-left text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Student</th>
                <th className="px-4 py-3 font-medium">Code</th>
                <th className="px-4 py-3 font-medium">Sections</th>
                <th className="px-4 py-3 text-center font-medium">Start</th>
                <th className="px-4 py-3 text-center font-medium">End</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5">
                    <span className="block" dir="auto">{a.student_name}</span>
                    <span className="text-muted">
                      {a.student_id}
                      {a.email && `, ${a.email}`}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 tabular-nums">{a.code}</td>
                  <td className="px-4 py-2.5 text-muted">
                    {a.attendance_sections.map((s) => sectionName.get(s.section_id)).filter(Boolean).join(', ') || '–'}
                  </td>
                  <td className={`px-4 py-2.5 text-center ${a.present_start ? 'text-success' : 'text-muted'}`}>{a.present_start ? 'Yes' : 'No'}</td>
                  <td className={`px-4 py-2.5 text-center ${a.present_end ? 'text-success' : 'text-muted'}`}>{a.present_end ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

function SectionsTab({ bundle, reload }: { bundle: EventBundle; reload: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    setBusy(true)
    setError('')
    const { error } = await supabase.from('event_sections').insert({
      event_id: bundle.event.id,
      section_code: String(form.get('section_code')).trim(),
      professor_name: String(form.get('professor_name')).trim(),
    })
    setBusy(false)
    if (error) return setError(readableError(error, 'That section is already on this event.'))
    formEl.reset()
    reload()
  }

  async function remove(id: number) {
    const { error } = await supabase.from('event_sections').delete().eq('id', id)
    if (error) return setError(readableError(error))
    reload()
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
      <form onSubmit={add} className="space-y-4">
        <p className="text-sm text-muted">
          Students pick their sections when they check out, so each professor can receive their own attendance sheet.
        </p>
        <Field label="Section" name="section_code" placeholder="ACC201-01" required maxLength={50} />
        <Field label="Professor" name="professor_name" required maxLength={200} />
        <Notice tone="error">{error}</Notice>
        <Button type="submit" busy={busy}>
          Add section
        </Button>
      </form>
      {bundle.sections.length === 0 ? (
        <Empty title="No sections yet" />
      ) : (
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          <AnimatePresence initial={false}>
            {bundle.sections.map((s) => (
              <motion.li key={s.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-center justify-between py-3">
                <span>
                  <span className="font-medium">{s.section_code}</span>
                  <span className="ml-3 text-muted">{s.professor_name}</span>
                </span>
                <button onClick={() => remove(s.id)} className="p-1 text-muted hover:text-danger" aria-label={`Remove ${s.section_code}`}>
                  <Trash2 className="size-4" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}

export default function EventAdmin() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { data, error, loading, reload } = useAsync(() => loadBundle(id), [id])
  const [tab, setTab] = useState<Tab>('Attendance')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  async function save(input: EventInput) {
    const { error } = await supabase.from('events').update(input).eq('id', id)
    if (error) return readableError(error)
    setSaved(true)
    reload()
    return null
  }

  async function remove() {
    setBusy(true)
    const { error } = await supabase.from('events').delete().eq('id', id)
    setBusy(false)
    if (!error) navigate('/portal/events')
  }

  const checkInBase = `${window.location.origin}${import.meta.env.BASE_URL}check-in/`

  return (
    <LoadState loading={loading && !data} error={error}>
      {!data ? (
        <Empty title="This event no longer exists">
          <Link to="/portal/events" className="text-council underline">
            Back to events
          </Link>
        </Empty>
      ) : (
        <>
          <Link to="/portal/events" className="text-sm text-council hover:underline">
            All events
          </Link>
          <PortalHeading
            title={data.event.title}
            lead={formatEventWindow(data.event.starts_at, data.event.ends_at)}
            actions={
              <>
                <Link to={`/events/${id}`} className="inline-flex items-center rounded-md px-4 py-2.5 text-sm text-council hover:bg-council-soft">
                  Public page
                </Link>
                <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                  Delete event
                </Button>
              </>
            }
          />

          <div role="tablist" className="mb-8 flex gap-1 overflow-x-auto border-b border-ink/10">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={`relative px-4 py-3 text-sm whitespace-nowrap ${tab === t ? 'text-council' : 'text-muted hover:text-ink'}`}
              >
                {t}
                {tab === t && <motion.span layoutId="event-tab" className="absolute inset-x-0 -bottom-px h-0.5 bg-council" />}
              </button>
            ))}
          </div>

          {tab === 'Attendance' && <AttendanceTab bundle={data} />}
          {tab === 'Check-in codes' &&
            (data.links ? (
              <div className="grid gap-6 md:grid-cols-2">
                <QrCard label="Check in" help="Show when the event starts. Scanning before the start time is refused." url={`${checkInBase}${data.links.start_token}`} />
                <QrCard label="Check out" help="Show when the event ends. Students also pick their class sections here." url={`${checkInBase}${data.links.end_token}`} />
              </div>
            ) : (
              <Notice tone="error">This event has no check-in links. Recreate the event.</Notice>
            ))}
          {tab === 'Class sections' && <SectionsTab bundle={data} reload={reload} />}
          {tab === 'Details' && (
            <div className="max-w-2xl space-y-4">
              <Notice tone="success">{saved && 'Changes saved.'}</Notice>
              <EventForm initial={data.event} submitLabel="Save changes" onSubmit={save} />
            </div>
          )}

          <ConfirmDialog
            open={confirmDelete}
            title="Delete this event?"
            message={`The event, its ${data.attendance.length} registrations and its attendance records will be permanently removed.`}
            confirmLabel="Delete event"
            busy={busy}
            onConfirm={remove}
            onCancel={() => setConfirmDelete(false)}
          />
        </>
      )}
    </LoadState>
  )
}
