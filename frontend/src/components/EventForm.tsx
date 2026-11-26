import { useState, type FormEvent } from 'react'
import { isoToKuwaitInput, kuwaitInputToIso } from '../lib/format'
import type { CouncilEvent } from '../lib/types'
import { Button, Field, Notice, TextArea } from './ui'

export interface EventInput {
  title: string
  description: string
  starts_at: string
  ends_at: string
  image_url: string | null
}

interface Props {
  initial?: CouncilEvent
  submitLabel: string
  onSubmit: (input: EventInput) => Promise<string | null>
}

export function EventForm({ initial, submitLabel, onSubmit }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const startsAt = kuwaitInputToIso(String(form.get('starts_at')))
    const endsAt = kuwaitInputToIso(String(form.get('ends_at')))
    if (endsAt < startsAt) return setError('The event must end after it starts.')
    setBusy(true)
    setError('')
    const message = await onSubmit({
      title: String(form.get('title')).trim(),
      description: String(form.get('description')).trim(),
      starts_at: startsAt,
      ends_at: endsAt,
      image_url: String(form.get('image_url')).trim() || null,
    })
    setBusy(false)
    if (message) setError(message)
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Title" name="title" required maxLength={255} defaultValue={initial?.title} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Starts"
          name="starts_at"
          type="datetime-local"
          required
          defaultValue={initial && isoToKuwaitInput(initial.starts_at)}
          hint="Kuwait time"
        />
        <Field label="Ends" name="ends_at" type="datetime-local" required defaultValue={initial && isoToKuwaitInput(initial.ends_at)} />
      </div>
      <TextArea label="Description" name="description" rows={4} maxLength={5000} defaultValue={initial?.description} />
      <Field
        label="Image link"
        name="image_url"
        type="url"
        pattern="https://.*"
        defaultValue={initial?.image_url ?? ''}
        hint="Optional. A Google Drive share link works if the file is shared with anyone who has the link."
      />
      <Notice tone="error">{error}</Notice>
      <Button type="submit" busy={busy}>
        {submitLabel}
      </Button>
    </form>
  )
}
