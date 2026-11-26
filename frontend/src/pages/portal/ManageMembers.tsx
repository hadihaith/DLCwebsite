import { Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { ConfirmDialog } from '../../components/Modal'
import { Button, LoadState, Notice } from '../../components/ui'
import { useAuth } from '../../lib/auth'
import { ROLE_LABELS, ROLE_ORDER } from '../../lib/council'
import { readableError } from '../../lib/errors'
import { formatDateTime } from '../../lib/format'
import { callManageMembers } from '../../lib/members'
import { supabase } from '../../lib/supabase'
import type { CouncilRole, Profile } from '../../lib/types'
import { unwrap, useAsync } from '../../lib/useAsync'
import { PortalHeading } from './PortalHeading'
import { SemesterSnapshots } from './SemesterSnapshots'

const isPendingRequest = (p: Profile) => !p.is_admin && !p.is_member && !p.approved_at

interface PendingRequestsProps {
  requests: Profile[]
  busyId: string | null
  onApprove: (user: Profile, role: CouncilRole) => void
  onDecline: (user: Profile) => void
}

function PendingRequests({ requests, busyId, onApprove, onDecline }: PendingRequestsProps) {
  const [roles, setRoles] = useState<Record<string, CouncilRole>>({})

  return (
    <section className="mb-12 rounded-lg border border-laurel/40 bg-laurel/5 p-5">
      <h2 className="text-2xl text-council">Waiting for approval ({requests.length})</h2>
      <p className="mt-1 text-sm text-muted">
        These accounts can sign in but see nothing until you approve them. Check that each person is on the council before approving.
      </p>
      <ul className="mt-4 divide-y divide-ink/10">
        <AnimatePresence initial={false}>
          {requests.map((u) => (
            <motion.li
              key={u.id}
              layout
              exit={{ opacity: 0, height: 0 }}
              className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">
                  {u.first_name} {u.last_name}
                </p>
                <p className="text-sm text-muted">
                  {u.username}, requested {formatDateTime(u.created_at)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Role for ${u.first_name}`}
                  value={roles[u.id] ?? 'MEMBER'}
                  onChange={(e) => setRoles({ ...roles, [u.id]: e.target.value as CouncilRole })}
                  className="rounded-md border border-ink/15 bg-white px-2 py-2 text-sm"
                >
                  {ROLE_ORDER.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
                <Button busy={busyId === u.id} onClick={() => onApprove(u, roles[u.id] ?? 'MEMBER')}>
                  Approve
                </Button>
                <Button variant="danger" disabled={busyId === u.id} onClick={() => onDecline(u)}>
                  Decline
                </Button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}

export default function ManageMembers() {
  const { profile: me, isPresident, isAdmin } = useAuth()
  const { data, error, loading, reload } = useAsync(
    () => unwrap(supabase.from('profiles').select('*').order('first_name')) as Promise<Profile[]>,
    [],
  )
  const [actionError, setActionError] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<Profile | null>(null)
  const [busy, setBusy] = useState(false)

  const requests = (data ?? []).filter(isPendingRequest).sort((a, b) => a.created_at.localeCompare(b.created_at))
  const users = (data ?? [])
    .filter((u) => !isPendingRequest(u))
    .sort(
      (a, b) =>
        Number(b.is_member) - Number(a.is_member) ||
        ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) ||
        a.first_name.localeCompare(b.first_name),
    )

  async function update(user: Profile, role: CouncilRole, isMember: boolean) {
    setSaving(user.id)
    setActionError('')
    const { error } = await supabase.rpc('update_member', { p_user_id: user.id, p_role: role, p_is_member: isMember })
    setSaving(null)
    if (error) return setActionError(readableError(error))
    reload()
  }

  async function remove() {
    if (!confirm) return
    setBusy(true)
    setActionError('')
    try {
      await callManageMembers({ action: 'delete', user_id: confirm.id })
      reload()
    } catch (err) {
      setActionError(readableError(err))
    } finally {
      setBusy(false)
      setConfirm(null)
    }
  }

  const canEdit = (u: Profile) => isPresident && (!u.is_admin || isAdmin)
  const declining = confirm !== null && isPendingRequest(confirm)

  return (
    <>
      <PortalHeading
        title="Members"
        lead={
          isPresident
            ? 'Approve account requests, change roles, mark former members as inactive, or remove accounts.'
            : 'Everyone with an approved portal account.'
        }
      />
      <Notice tone="error">{actionError}</Notice>
      <LoadState loading={loading} error={error}>
        {isPresident && requests.length > 0 && (
          <PendingRequests requests={requests} busyId={saving} onApprove={(u, role) => update(u, role, true)} onDecline={setConfirm} />
        )}
        <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white">
          <table className="w-full min-w-[40rem] text-sm">
            <thead className="border-b border-ink/10 text-left text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Active member</th>
                {isPresident && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/5">
              <AnimatePresence initial={false}>
                {users.map((u) => (
                  <motion.tr key={u.id} layout exit={{ opacity: 0 }} className={u.is_member || u.is_admin ? '' : 'text-muted'}>
                    <td className="px-4 py-3">
                      <span className="block font-medium">
                        {u.first_name} {u.last_name}
                        {u.id === me?.id && <span className="ml-2 text-xs text-muted">you</span>}
                      </span>
                      <span className="text-muted">
                        {u.username}
                        {u.is_admin && ', administrator'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {canEdit(u) ? (
                        <select
                          aria-label={`Role for ${u.first_name}`}
                          value={u.role}
                          disabled={saving === u.id}
                          onChange={(e) => update(u, e.target.value as CouncilRole, u.is_member)}
                          className="rounded border border-ink/15 bg-white px-2 py-1"
                        >
                          {ROLE_ORDER.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        ROLE_LABELS[u.role]
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={u.is_member}
                        disabled={!canEdit(u) || saving === u.id}
                        onChange={(e) => update(u, u.role, e.target.checked)}
                        aria-label={`${u.first_name} is an active member`}
                        className="size-4 accent-council"
                      />
                    </td>
                    {isPresident && (
                      <td className="px-4 py-3 text-right">
                        {canEdit(u) && u.id !== me?.id && (
                          <button onClick={() => setConfirm(u)} className="text-muted hover:text-danger" aria-label={`Remove ${u.first_name}`}>
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </LoadState>
      <SemesterSnapshots />
      <ConfirmDialog
        open={confirm !== null}
        title={declining ? `Decline ${confirm?.first_name}'s request?` : `Remove ${confirm?.first_name ?? ''}'s account?`}
        message={
          declining
            ? 'The account will be deleted. They can send a new request later.'
            : 'They will no longer be able to sign in, and their replies on the contact page will stay without a linked account. To keep the account but hide them from the members page, untick “Active member” instead.'
        }
        confirmLabel={declining ? 'Decline request' : 'Remove account'}
        busy={busy}
        onConfirm={remove}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}
