interface SupabaseLikeError {
  code?: string
  message?: string
}

export function readableError(error: unknown, duplicateMessage?: string): string {
  const err = (error ?? {}) as SupabaseLikeError
  if (err.code === '23505' && duplicateMessage) return duplicateMessage
  if (err.code === '42501') return err.message?.includes('permission denied') ? 'Your account cannot do that.' : err.message ?? 'Your account cannot do that.'
  if (err.message?.includes('Failed to fetch')) return 'Could not reach the server. Check your connection and try again.'
  return err.message || 'Something went wrong. Try again.'
}
