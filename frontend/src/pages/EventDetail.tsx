import { CalendarDays } from 'lucide-react'
import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CodeDisplay } from '../components/CodeDisplay'
import { Section } from '../components/PageHeader'
import { Button, Empty, Field, LoadState, Notice } from '../components/ui'
import { readableError } from '../lib/errors'
import { eventStatus, formatEventWindow } from '../lib/format'
import { embeddableImageUrl } from '../lib/images'
import { supabase } from '../lib/supabase'
import type { CouncilEvent } from '../lib/types'
import { unwrap, useAsync } from '../lib/useAsync'

interface Registration {
  code: string
  already_registered: boolean
}

function RegisterForm({ event }: { event: CouncilEvent }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Registration | null>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    const { data, error } = await supabase.rpc('register_for_event', {
      p_event_id: event.id,
      p_student_id: form.get('student_id'),
      p_student_name: form.get('student_name'),
      p_email: form.get('email') || null,
    })
    setBusy(false)
    if (error) return setError(readableError(error))
    setResult((data as Registration[])[0])
  }

  if (result) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
        <p className="text-muted">{result.already_registered ? 'You were already registered. Your code is' : 'You are registered. Your code is'}</p>
        <div className="mt-5">
          <CodeDisplay code={result.code} />
        </div>
        <p className="mx-auto mt-6 max-w-sm text-sm text-muted">
          Screenshot or write down this code. At the event, scan the check-in QR code at the start and again at the end, and
          enter this code both times.
        </p>
      </motion.div>
    )
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Student ID" name="student_id" inputMode="numeric" autoComplete="off" required />
      <Field label="Full name" name="student_name" autoComplete="name" required />
      <Field label="Email" name="email" type="email" autoComplete="email" hint="Optional" />
      <Notice tone="error">{error}</Notice>
      <Button type="submit" busy={busy} className="w-full">
        Register and get my code
      </Button>
    </form>
  )
}

export default function EventDetail() {
  const { id } = useParams()
  const { data, error, loading } = useAsync(
    () => unwrap(supabase.from('events').select('*').eq('id', Number(id)).maybeSingle()) as Promise<CouncilEvent | null>,
    [id],
  )
  const event = data
  const image = embeddableImageUrl(event?.image_url)
  const status = event ? eventStatus(event.starts_at, event.ends_at) : null

  return (
    <Section>
      <LoadState loading={loading} error={error}>
        {!event ? (
          <Empty title="This event does not exist">
            <Link to="/events" className="text-council underline">
              See all events
            </Link>
          </Empty>
        ) : (
          <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
            <article>
              <Link to="/events" className="text-sm text-council hover:underline">
                All events
              </Link>
              <h1 className="mt-3 text-4xl text-council sm:text-title">{event.title}</h1>
              <p className="mt-4 flex items-center gap-2 text-muted">
                <CalendarDays className="size-4" /> {formatEventWindow(event.starts_at, event.ends_at)}
              </p>
              {image && <img src={image} alt="" className="mt-8 w-full rounded-lg object-cover" />}
              {event.description && <p className="mt-8 text-lg leading-relaxed whitespace-pre-line text-ink/80">{event.description}</p>}
            </article>

            <aside className="self-start rounded-lg border border-council/15 bg-white p-6 shadow-sm lg:sticky lg:top-24">
              <h2 className="text-2xl text-council">{status === 'past' ? 'Registration closed' : 'Register for this event'}</h2>
              {status === 'past' ? (
                <p className="mt-3 text-muted">This event has ended.</p>
              ) : (
                <div className="mt-5">
                  <RegisterForm event={event} />
                </div>
              )}
            </aside>
          </div>
        )}
      </LoadState>
    </Section>
  )
}
