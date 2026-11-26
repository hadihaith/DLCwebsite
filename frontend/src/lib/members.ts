import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from './supabase'

// Calls the manage-members edge function and surfaces its error message.
export async function callManageMembers<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('manage-members', { body })
  if (error instanceof FunctionsHttpError) {
    const payload = await error.context.json().catch(() => null)
    throw new Error(payload?.error ?? 'The request was refused.')
  }
  if (error) throw error
  return data as T
}
