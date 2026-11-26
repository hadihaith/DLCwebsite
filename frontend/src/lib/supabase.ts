import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(url && anonKey)

// Falls back to an unreachable local URL so static pages still render before
// the project is connected; data requests then fail with a readable error.
export const supabase = createClient(url ?? 'http://127.0.0.1:54321', anonKey ?? 'not-configured')

// Members sign in with a username; Supabase Auth needs an email, so one is made up
// from it. The .invalid domain is reserved and can never receive mail, so password
// reset links requested for these addresses cannot reach anyone. Keep this value
// identical in src/lib/supabase.ts and supabase/functions/manage-members/index.ts.
export const MEMBER_EMAIL_DOMAIN = 'members.dlc-cba.invalid'
