import { CircleCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { Button, Empty, LoadState, Notice } from '../components/ui'
import { readableError } from '../lib/errors'
import { formatEventWindow } from '../lib/format'
import { supabase } from '../lib/supabase'
import { unwrap, useAsync } from '../lib/useAsync'

interface CheckInDetails {
  event_id: number
  title: string
  starts_at: string
  ends_at: string
  stage: 'start' | 'end'
  sections: { id: number; section_code: string; professor_name: string }[]
}

export default function CheckIn() {
  const { token = '' } = useParams()
  const { data, error, loading } = useAsync(
    () => unwrap(supabase.rpc('check_in_details', { p_token: token })) as Promise<CheckInDetails[]>,
    [token],
  )
  const details = data?.[0]
  const [code, setCode] = useState('')
  const [sections, setSections] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [done, setDone] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setSubmitError('')
    const { data, error } = await supabase.rpc('record_check_in', { p_token: token, p_code: code, p_section_ids: sections })
    setBusy(false)
    if (error) return setSubmitError(readableError(error))
    setDone((data as { student_name: string }[])[0].student_name)
  }

  const toggle = (id: number) => setSections((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <LoadState loading={loading} error={error}>
        {!details ? (
          <Empty title="This check-in link is not valid">Scan the QR code shown at the event.</Empty>
        ) : done ? (
          <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }}>
              <CircleCheck className="mx-auto size-16 text-success" />
            </motion.div>
            <h1 className="mt-5 text-3xl text-council">{details.stage === 'start' ? 'You are checked in' : 'You are checked out'}</h1>
            <p className="mt-3 text-muted">
              Thanks, {done}. Your {details.stage === 'start' ? 'arrival' : 'attendance'} at {details.title} is recorded.
            </p>
          </motion.div>
        ) : (
          <>
            <p className="text-sm text-laurel">{details.stage === 'start' ? 'Check in' : 'Check out'}</p>
            <h1 className="mt-1 text-3xl text-council">{details.title}</h1>
            <p className="mt-2 text-sm text-muted">{formatEventWindow(details.starts_at, details.ends_at)}</p>

            <form onSubmit={submit} className="mt-8 space-y-6">
              <label className="block">
                <span className="text-sm font-medium">Your 6-digit code</span>
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  minLength={6}
                  className="field-input mt-2 text-center font-display text-4xl tracking-[0.4em]"
                />
                <span className="mt-2 block text-sm text-muted">You received it when you registered for the event.</span>
              </label>

              {details.stage === 'end' && details.sections.length > 0 && (
                <fieldset>
                  <legend className="text-sm font-medium">Which of your classes should get credit?</legend>
                  <div className="mt-3 space-y-2">
                    {details.sections.map((s) => (
                      <label
                        key={s.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-md border px-4 py-3 transition-colors ${
                          sections.includes(s.id) ? 'border-council bg-council-soft' : 'border-ink/15'
                        }`}
                      >
                        <input type="checkbox" checked={sections.includes(s.id)} onChange={() => toggle(s.id)} className="accent-council" />
                        <span>
                          <span className="block font-medium">{s.section_code}</span>
                          <span className="text-sm text-muted">{s.professor_name}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <Notice tone="error">{submitError}</Notice>
              <Button type="submit" busy={busy} disabled={code.length !== 6} className="w-full py-3 text-base">
                {details.stage === 'start' ? 'Check in' : 'Check out'}
              </Button>
            </form>
          </>
        )}
      </LoadState>
    </div>
  )
}
