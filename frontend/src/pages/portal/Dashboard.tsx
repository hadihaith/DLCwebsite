import { Link } from 'react-router-dom'
import { DateBlock } from '../../components/DateBlock'
import { LoadState } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { MEMBERSHIP_RULES } from '../../lib/council'
import { eventStatus, formatEventWindow, termLabel } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { CouncilEvent, DeanListTerm } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'

async function loadOverview() {
  const [applications, eligible, members, requests, terms, events] = await Promise.all([
    supabase.from('membership_applications').select('id', { count: 'exact', head: true }),
    supabase
      .from('membership_applications')
      .select('id', { count: 'exact', head: true })
      .gte('gpa', MEMBERSHIP_RULES.minGpa)
      .gte('passed_credits', MEMBERSHIP_RULES.minCredits),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('is_member', true),
    supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('is_member', false)
      .eq('is_admin', false)
      .is('approved_at', null),
    unwrap(supabase.rpc('dean_list_terms')) as Promise<DeanListTerm[]>,
    unwrap(supabase.from('events').select('*').gte('ends_at', new Date().toISOString()).order('starts_at').limit(4)) as Promise<CouncilEvent[]>,
  ])
  for (const r of [applications, eligible, members, requests]) if (r.error) throw r.error
  return {
    applications: applications.count ?? 0,
    eligible: eligible.count ?? 0,
    members: members.count ?? 0,
    requests: requests.count ?? 0,
    latestTerm: terms[0],
    events,
  }
}

export default function Dashboard() {
  const { profile, isPresident } = useAuth()
  const { data, error, loading } = useAsync(loadOverview, [])

  return (
    <>
      <PortalHeading title={`Welcome back, ${profile?.first_name ?? ''}`} />
      <LoadState loading={loading} error={error}>
        {data && (
          <>
            {isPresident && data.requests > 0 && (
              <Link
                to="/portal/members"
                className="mb-6 flex items-center justify-between gap-4 rounded-lg border border-laurel/40 bg-laurel/5 px-5 py-4 hover:border-laurel"
              >
                <span>
                  <span className="font-display text-xl text-council">
                    {data.requests} account {data.requests === 1 ? 'request' : 'requests'}
                  </span>{' '}
                  waiting for your approval
                </span>
                <span className="text-sm text-council">Review</span>
              </Link>
            )}
            <dl className="grid gap-px overflow-hidden rounded-lg border border-ink/10 bg-ink/10 sm:grid-cols-3">
              <Link to="/portal/applications" className="bg-white p-6 transition-colors hover:bg-council-soft">
                <dt className="text-sm text-muted">Membership applications</dt>
                <dd className="mt-2 font-display text-4xl text-council">{data.applications}</dd>
                <dd className="mt-1 text-sm text-muted">{data.eligible} meet the requirements</dd>
              </Link>
              <Link to="/portal/members" className="bg-white p-6 transition-colors hover:bg-council-soft">
                <dt className="text-sm text-muted">Active members</dt>
                <dd className="mt-2 font-display text-4xl text-council">{data.members}</dd>
              </Link>
              <Link to="/deans-list" className="bg-white p-6 transition-colors hover:bg-council-soft">
                <dt className="text-sm text-muted">Latest dean's list</dt>
                <dd className="mt-2 font-display text-4xl text-council">{data.latestTerm?.student_count ?? 0}</dd>
                <dd className="mt-1 text-sm text-muted">
                  {data.latestTerm ? `students, ${termLabel(data.latestTerm.semester, data.latestTerm.year)}` : 'No list uploaded yet'}
                </dd>
              </Link>
            </dl>

            <div className="mt-12 flex items-end justify-between">
              <h2 className="text-2xl text-council">Upcoming events</h2>
              <Link to="/portal/events" className="text-sm text-council hover:underline">
                Manage events
              </Link>
            </div>
            {data.events.length === 0 ? (
              <p className="mt-4 text-muted">No upcoming events. Create one from the events page.</p>
            ) : (
              <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
                {data.events.map((e) => (
                  <li key={e.id}>
                    <Link to={`/portal/events/${e.id}`} className="flex items-center gap-4 py-4 hover:text-council">
                      <DateBlock iso={e.starts_at} />
                      <div>
                        <p className="font-display text-xl">{e.title}</p>
                        <p className="text-sm text-muted">
                          {formatEventWindow(e.starts_at, e.ends_at)}
                          {eventStatus(e.starts_at, e.ends_at) === 'live' && <span className="ml-2 text-success">Happening now</span>}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </LoadState>
    </>
  )
}
