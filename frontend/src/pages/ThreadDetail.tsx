import { Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ConfirmDialog } from '../components/Modal'
import { Section } from '../components/PageHeader'
import { Button, Empty, LoadState, Notice, TextArea } from '../components/ui'
import { useAuth } from '../lib/auth'
import { CHECK_MESSAGES, readableError } from '../lib/errors'
import { formatDateTime } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { Thread, ThreadReply } from '../lib/types'
import { unwrap, useAsync } from '../lib/useAsync'

export default function ThreadDetail() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { isCouncil } = useAuth()
  const { data, error, loading, reload } = useAsync(
    () =>
      unwrap(supabase.from('threads').select('*, thread_replies(*)').eq('id', id).order('created_at', { referencedTable: 'thread_replies' }).maybeSingle()) as Promise<
        (Thread & { thread_replies: ThreadReply[] }) | null
      >,
    [id],
  )
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirm, setConfirm] = useState<{ kind: 'thread' } | { kind: 'reply'; id: number } | null>(null)

  async function reply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const content = String(new FormData(formEl).get('content')).trim()
    if (!content) return setActionError(CHECK_MESSAGES.thread_replies_content_check)
    setBusy(true)
    setActionError('')
    const { error } = await supabase.from('thread_replies').insert({ thread_id: id, content })
    setBusy(false)
    if (error) return setActionError(readableError(error))
    formEl.reset()
    reload()
  }

  async function toggleResolved(thread: Thread) {
    const { error } = await supabase.from('threads').update({ is_resolved: !thread.is_resolved }).eq('id', id)
    if (error) return setActionError(readableError(error))
    reload()
  }

  async function remove() {
    if (!confirm) return
    setBusy(true)
    const request =
      confirm.kind === 'thread'
        ? supabase.from('threads').delete().eq('id', id)
        : supabase.from('thread_replies').delete().eq('id', confirm.id)
    const { error } = await request
    setBusy(false)
    setConfirm(null)
    if (error) return setActionError(readableError(error))
    if (confirm.kind === 'thread') navigate('/contact')
    else reload()
  }

  return (
    <Section className="max-w-3xl">
      <Link to="/contact" className="text-sm text-council hover:underline">
        All questions
      </Link>
      <LoadState loading={loading} error={error}>
        {!data ? (
          <div className="mt-6">
            <Empty title="This question was removed" />
          </div>
        ) : (
          <>
            <article className="mt-4">
              <h1 className="text-4xl text-council" dir="auto">
                {data.title}
              </h1>
              <p className="mt-2 text-sm text-muted">
                Asked {formatDateTime(data.created_at)}
                {data.is_resolved && <span className="ml-3 text-success">Answered</span>}
              </p>
              <p className="mt-6 text-lg leading-relaxed whitespace-pre-line" dir="auto">
                {data.content}
              </p>
              {isCouncil && (
                <div className="mt-6 flex gap-2">
                  <Button variant="secondary" onClick={() => toggleResolved(data)}>
                    {data.is_resolved ? 'Mark as open' : 'Mark as answered'}
                  </Button>
                  <Button variant="danger" onClick={() => setConfirm({ kind: 'thread' })}>
                    Delete question
                  </Button>
                </div>
              )}
            </article>

            <h2 className="mt-14 text-2xl text-council">
              {data.thread_replies.length === 0 ? 'No replies yet' : `${data.thread_replies.length} ${data.thread_replies.length === 1 ? 'reply' : 'replies'}`}
            </h2>
            <ol className="mt-4 space-y-4">
              <AnimatePresence initial={false}>
                {data.thread_replies.map((r) => (
                  <motion.li
                    key={r.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-lg border-l-4 border-council bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm">
                        <span className="font-medium text-council">{r.author_name}</span>
                        <span className="ml-2 text-muted">{formatDateTime(r.created_at)}</span>
                      </p>
                      {isCouncil && (
                        <button onClick={() => setConfirm({ kind: 'reply', id: r.id })} className="text-muted hover:text-danger" aria-label="Delete reply">
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-line" dir="auto">
                      {r.content}
                    </p>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>

            <div className="mt-6">
              <Notice tone="error">{actionError}</Notice>
            </div>

            {isCouncil ? (
              <form onSubmit={reply} className="mt-8 space-y-4">
                <TextArea label="Reply as a council member" name="content" required maxLength={5000} />
                <Button type="submit" busy={busy}>
                  Post reply
                </Button>
              </form>
            ) : (
              <p className="mt-8 text-sm text-muted">Council members reply to questions here.</p>
            )}
          </>
        )}
      </LoadState>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'thread' ? 'Delete this question?' : 'Delete this reply?'}
        message={confirm?.kind === 'thread' ? 'The question and all its replies will be removed for everyone.' : 'The reply will be removed for everyone.'}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </Section>
  )
}
