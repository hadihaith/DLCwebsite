import { MessageCircle } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader, Section } from '../components/PageHeader'
import { Button, Empty, Field, LoadState, Notice, TextArea } from '../components/ui'
import { CHECK_MESSAGES, readableError } from '../lib/errors'
import { formatDate } from '../lib/format'
import { supabase } from '../lib/supabase'
import type { SiteSettings, Thread } from '../lib/types'
import { unwrap, useAsync } from '../lib/useAsync'

const PAGE_SIZE = 8

type ThreadWithCount = Thread & { thread_replies: { count: number }[] }

function AskForm({ settings, onPosted }: { settings: SiteSettings | undefined; onPosted: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [posted, setPosted] = useState(false)

  if (settings && !settings.allow_new_threads) {
    return <Notice tone="info">{settings.closure_message}</Notice>
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formEl = e.currentTarget
    const form = new FormData(formEl)
    const title = String(form.get('title')).trim()
    const content = String(form.get('content')).trim()
    setPosted(false)
    if (title.length < 3) return setError(CHECK_MESSAGES.threads_title_check)
    if (!content) return setError(CHECK_MESSAGES.threads_content_check)
    setBusy(true)
    setError('')
    const { error } = await supabase.from('threads').insert({ title, content })
    setBusy(false)
    if (error) return setError(readableError(error))
    formEl.reset()
    setPosted(true)
    onPosted()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Subject" name="title" required minLength={3} maxLength={200} />
      <TextArea label="Your question" name="content" required maxLength={5000} rows={5} />
      <p className="text-sm text-muted">Questions are public and anonymous. Do not include your student ID or phone number.</p>
      <Notice tone="error">{error}</Notice>
      <Notice tone="success">{posted && 'Your question is posted. A council member will reply here.'}</Notice>
      <Button type="submit" busy={busy}>
        Post question
      </Button>
    </form>
  )
}

export default function Contact() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const settings = useAsync(
    () => unwrap(supabase.from('site_settings').select('*').eq('id', 1).single()) as Promise<SiteSettings>,
    [],
  )
  const threads = useAsync(async () => {
    const from = (page - 1) * PAGE_SIZE
    const { data, error, count } = await supabase
      .from('threads')
      .select('*, thread_replies(count)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    return { rows: data as ThreadWithCount[], count: count ?? 0 }
  }, [page])
  const pages = Math.ceil((threads.data?.count ?? 0) / PAGE_SIZE)

  return (
    <>
      <PageHeader title="Ask the council" lead="Questions about courses, the dean's list or college life. Council members answer publicly so others can read the replies too." />
      <Section className="grid gap-14 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-2xl text-council">Ask a question</h2>
          <div className="mt-5">
            <AskForm settings={settings.data} onPosted={threads.reload} />
          </div>
        </div>

        <div>
          <h2 className="text-2xl text-council">Recent questions</h2>
          <LoadState loading={threads.loading} error={threads.error}>
            {threads.data?.rows.length === 0 ? (
              <div className="mt-5">
                <Empty title="No questions yet">Be the first to ask.</Empty>
              </div>
            ) : (
              <ul className="mt-3">
                {threads.data?.rows.map((t) => {
                  const replies = t.thread_replies[0]?.count ?? 0
                  return (
                    <li key={t.id}>
                      <Link to={`/contact/${t.id}`} className="group block border-b border-ink/10 py-5">
                        <div className="flex items-start justify-between gap-4">
                          <h3 className="text-xl text-ink group-hover:text-council" dir="auto">
                            {t.title}
                          </h3>
                          <span className={`flex shrink-0 items-center gap-1.5 text-sm ${replies ? 'text-council' : 'text-muted'}`}>
                            <MessageCircle className="size-4" /> {replies}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-ink/70" dir="auto">
                          {t.content}
                        </p>
                        <p className="mt-2 text-xs text-muted">
                          {formatDate(t.created_at)}
                          {t.is_resolved && <span className="ml-3 text-success">Answered</span>}
                        </p>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
            {pages > 1 && (
              <nav aria-label="Pages" className="mt-6 flex items-center gap-3">
                <Button variant="secondary" disabled={page <= 1} onClick={() => setParams({ page: String(page - 1) })}>
                  Newer
                </Button>
                <span className="text-sm text-muted">
                  Page {page} of {pages}
                </span>
                <Button variant="secondary" disabled={page >= pages} onClick={() => setParams({ page: String(page + 1) })}>
                  Older
                </Button>
              </nav>
            )}
          </LoadState>
        </div>
      </Section>
    </>
  )
}
