import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { DateBlock } from '../../components/DateBlock'
import { EventForm, type EventInput } from '../../components/EventForm'
import { Modal } from '../../components/Modal'
import { Button, Empty, LoadState } from '../../components/ui'
import { readableError } from '../../lib/errors'
import { eventStatus, formatEventWindow } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { CouncilEvent } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'

type EventWithCounts = CouncilEvent & { attendance: { present_start: boolean; present_end: boolean }[] }

const STATUS_LABEL = { live: 'Happening now', upcoming: 'Upcoming', past: 'Ended' }

export default function EventsAdmin() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const { data, error, loading } = useAsync(
    () =>
      unwrap(supabase.from('events').select('*, attendance(present_start, present_end)').order('starts_at', { ascending: false })) as Promise<
        EventWithCounts[]
      >,
    [],
  )

  async function create(input: EventInput) {
    const { data, error } = await supabase.from('events').insert(input).select('id').single()
    if (error) return readableError(error)
    navigate(`/portal/events/${data.id}`)
    return null
  }

  return (
    <>
      <PortalHeading
        title="Events"
        lead="Create events, print their check-in QR codes and follow attendance."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> New event
          </Button>
        }
      />
      <LoadState loading={loading} error={error}>
        {data?.length === 0 ? (
          <Empty title="No events yet">Create the first one with the New event button.</Empty>
        ) : (
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {data?.map((e) => {
              const status = eventStatus(e.starts_at, e.ends_at)
              const registered = e.attendance.length
              const both = e.attendance.filter((a) => a.present_start && a.present_end).length
              return (
                <li key={e.id}>
                  <Link to={`/portal/events/${e.id}`} className="grid gap-4 py-4 hover:text-council sm:grid-cols-[auto_1fr_auto] sm:items-center">
                    <DateBlock iso={e.starts_at} muted={status === 'past'} />
                    <div>
                      <p className="font-display text-xl">{e.title}</p>
                      <p className="text-sm text-muted">
                        {formatEventWindow(e.starts_at, e.ends_at)}, {STATUS_LABEL[status].toLowerCase()}
                      </p>
                    </div>
                    <p className="text-sm text-muted sm:text-right">
                      <span className="font-display text-2xl text-council">{registered}</span> registered
                      <br />
                      {both} attended start and end
                    </p>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </LoadState>
      <Modal open={creating} onClose={() => setCreating(false)} title="New event">
        <EventForm submitLabel="Create event" onSubmit={create} />
      </Modal>
    </>
  )
}
