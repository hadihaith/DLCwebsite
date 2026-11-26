import { useState, type FormEvent } from 'react'
import { Button, LoadState, Notice, TextArea } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { readableError } from '../../lib/errors'
import { formatDateTime } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { SiteSettings } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'
import { OfficerOnly } from './RequireCouncil'

export default function ContactSettings() {
  const { isOfficer } = useAuth()
  const { data, error, loading, reload } = useAsync(
    () => unwrap(supabase.from('site_settings').select('*').eq('id', 1).single()) as Promise<SiteSettings>,
    [],
  )
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)

  async function save(changes: Partial<SiteSettings>, done: string) {
    setBusy(true)
    setStatus(null)
    const { error } = await supabase.from('site_settings').update(changes).eq('id', 1)
    setBusy(false)
    if (error) return setStatus({ tone: 'error', text: readableError(error) })
    setStatus({ tone: 'success', text: done })
    reload()
  }

  function saveMessage(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    save({ closure_message: String(new FormData(e.currentTarget).get('message')).trim() }, 'Message saved.')
  }

  return (
    <OfficerOnly allowed={isOfficer}>
      <PortalHeading title="Contact settings" lead="Pause new questions on the contact page, for example during exams or between semesters." />
      <LoadState loading={loading} error={error}>
        {data && (
          <div className="max-w-2xl space-y-10">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-ink/10 bg-white p-6">
              <div>
                <p className="font-display text-2xl text-council">
                  {data.allow_new_threads ? 'Students can ask questions' : 'New questions are paused'}
                </p>
                <p className="mt-1 text-sm text-muted">Last changed {formatDateTime(data.updated_at)}</p>
              </div>
              <Button
                variant={data.allow_new_threads ? 'secondary' : 'primary'}
                busy={busy}
                onClick={() =>
                  save(
                    { allow_new_threads: !data.allow_new_threads },
                    data.allow_new_threads ? 'New questions are paused.' : 'Students can ask questions again.',
                  )
                }
              >
                {data.allow_new_threads ? 'Pause new questions' : 'Allow new questions'}
              </Button>
            </section>

            <form key={data.updated_at} onSubmit={saveMessage} className="space-y-4">
              <TextArea
                label="Message shown while questions are paused"
                name="message"
                defaultValue={data.closure_message}
                required
                maxLength={500}
              />
              <Button type="submit" variant="secondary" busy={busy}>
                Save message
              </Button>
            </form>
            {status && <Notice tone={status.tone}>{status.text}</Notice>}
          </div>
        )}
      </LoadState>
    </OfficerOnly>
  )
}
