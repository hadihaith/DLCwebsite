// Account requests and removals. Runs with the service role key, which never
// leaves Supabase.
//   register  open to anyone: creates an account with no council access until
//             the president approves it (update_member in the database)
//   delete    president only: declines a request or removes a member
import { createClient } from 'npm:@supabase/supabase-js@2'

// Must match MEMBER_EMAIL_DOMAIN in src/lib/supabase.ts.
const MEMBER_EMAIL_DOMAIN = 'members.dlc-cba.invalid'
// Stops a flood of sign-ups from burying real requests; the president clears them.
const MAX_PENDING_REQUESTS = 50

type Role = 'PRESIDENT' | 'VICE_PRESIDENT' | 'SECRETARY' | 'TREASURER' | 'MANAGER' | 'MEMBER'

interface Registration {
  username: string
  password: string
  first_name: string
  last_name: string
}

type Body = ({ action: 'register' } & Registration) | { action: 'delete'; user_id: string }

interface Profile {
  id: string
  role: Role
  is_member: boolean
  is_admin: boolean
}

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

function validate(r: Registration): string | null {
  if (!/^[a-zA-Z0-9._-]{3,40}$/.test(r.username ?? '')) {
    return 'Usernames use 3–40 letters, numbers, dots, dashes or underscores.'
  }
  if ((r.password ?? '').length < 8) return 'Passwords need at least 8 characters.'
  const first = r.first_name?.trim() ?? ''
  const last = r.last_name?.trim() ?? ''
  if (!first || !last || first.length > 60 || last.length > 60) return 'Enter your first and last name.'
  return null
}

async function register(r: Registration) {
  const problem = validate(r)
  if (problem) return reply(400, { error: problem })

  const { count } = await admin
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('is_member', false)
    .eq('is_admin', false)
    .is('approved_at', null)
  if ((count ?? 0) >= MAX_PENDING_REQUESTS) {
    return reply(429, { error: 'Too many account requests are waiting for approval. Try again in a few days.' })
  }

  const username = r.username.toLowerCase()
  const { data, error } = await admin.auth.admin.createUser({
    email: `${username}@${MEMBER_EMAIL_DOMAIN}`,
    password: r.password,
    email_confirm: true,
    user_metadata: { username },
  })
  if (error || !data.user) {
    const taken = error?.message.toLowerCase().includes('already')
    return reply(taken ? 409 : 500, { error: taken ? 'That username is already taken.' : (error?.message ?? 'Could not create the account.') })
  }

  // role and is_member keep their defaults (MEMBER, false): no access until approved.
  const { error: profileError } = await admin.from('profiles').insert({
    id: data.user.id,
    username,
    first_name: r.first_name.trim(),
    last_name: r.last_name.trim(),
    is_member: false,
  })
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id)
    return reply(500, { error: profileError.message })
  }

  return reply(200, { username })
}

async function remove(req: Request, userId: string) {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '')
  const { data: auth } = token ? await admin.auth.getUser(token) : { data: { user: null } }
  if (!auth.user) return reply(401, { error: 'Sign in first.' })

  const { data: caller } = await admin.from('profiles').select('id, role, is_member, is_admin').eq('id', auth.user.id).single<Profile>()
  if (!caller || !(caller.is_admin || (caller.is_member && caller.role === 'PRESIDENT'))) {
    return reply(403, { error: 'Only the president can remove accounts.' })
  }
  if (userId === caller.id) return reply(400, { error: 'You cannot remove your own account.' })

  const { data: target } = await admin.from('profiles').select('id, role, is_member, is_admin').eq('id', userId).single<Profile>()
  if (!target) return reply(404, { error: 'That account no longer exists.' })
  if (target.is_admin && !caller.is_admin) return reply(403, { error: 'Administrator accounts can only be removed by an administrator.' })

  if (target.role === 'PRESIDENT' && target.is_member && !caller.is_admin) {
    const { count } = await admin.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'PRESIDENT').eq('is_member', true)
    if ((count ?? 0) <= 1) return reply(400, { error: 'The council needs at least one president.' })
  }

  const { error } = await admin.auth.admin.deleteUser(userId)
  if (error) return reply(500, { error: error.message })
  return reply(200, { removed: userId })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return reply(405, { error: 'Use POST.' })

  let body: Body
  try {
    body = await req.json()
  } catch {
    return reply(400, { error: 'The request body must be JSON.' })
  }

  if (body.action === 'register') return register(body)
  if (body.action === 'delete') return remove(req, body.user_id)
  return reply(400, { error: 'Unknown action.' })
})
