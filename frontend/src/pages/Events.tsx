import { Link } from 'react-router-dom'
import { DateBlock } from '../components/DateBlock'
import { PageHeader, Section } from '../components/PageHeader'
import { Empty, LoadState } from '../components/ui'
import { eventStatus, formatEventWindow } from '../lib/format'
import { embeddableImageUrl } from '../lib/images'
import { supabase } from '../lib/supabase'
import type { CouncilEvent } from '../lib/types'
import { unwrap, useAsync } from '../lib/useAsync'

function EventRow({ event }: { event: CouncilEvent }) {
  const status = eventStatus(event.starts_at, event.ends_at)
  const image = embeddableImageUrl(event.image_url)
  return (
    <li>
      <Link
        to={`/events/${event.id}`}
        className="group grid gap-5 border-b border-ink/10 py-6 transition-colors sm:grid-cols-[auto_1fr_auto] sm:items-center"
      >
        <DateBlock iso={event.starts_at} muted={status === 'past'} />
        <div className="min-w-0">
          <h3 className="text-2xl text-ink transition-colors group-hover:text-council">{event.title}</h3>
          <p className="mt-1 text-sm text-muted">{formatEventWindow(event.starts_at, event.ends_at)}</p>
          {event.description && <p className="mt-2 line-clamp-2 max-w-2xl text-ink/75">{event.description}</p>}
        </div>
        <div className="flex items-center gap-4">
          {status === 'live' && <span className="rounded-full bg-success/10 px-3 py-1 text-sm text-success">Happening now</span>}
          {image && <img src={image} alt="" className="hidden h-20 w-32 rounded-md object-cover md:block" loading="lazy" />}
        </div>
      </Link>
    </li>
  )
}

export default function Events() {
  const { data, error, loading } = useAsync(
    () => unwrap(supabase.from('events').select('*').order('starts_at', { ascending: false })) as Promise<CouncilEvent[]>,
    [],
  )
  const events = data ?? []
  const current = events.filter((e) => eventStatus(e.starts_at, e.ends_at) !== 'past').reverse()
  const past = events.filter((e) => eventStatus(e.starts_at, e.ends_at) === 'past')

  return (
    <>
      <PageHeader title="Events" lead="Seminars, workshops and gatherings run by the council. Register to get your check-in code." />
      <Section>
        <LoadState loading={loading} error={error}>
          <h2 className="text-3xl text-council">Coming up</h2>
          {current.length === 0 ? (
            <div className="mt-6">
              <Empty title="Nothing scheduled right now">New events are announced on the council's social media.</Empty>
            </div>
          ) : (
            <ul className="mt-4">{current.map((e) => <EventRow key={e.id} event={e} />)}</ul>
          )}
          {past.length > 0 && (
            <>
              <h2 className="mt-16 text-3xl text-council">Past events</h2>
              <ul className="mt-4">{past.map((e) => <EventRow key={e.id} event={e} />)}</ul>
            </>
          )}
        </LoadState>
      </Section>
    </>
  )
}
