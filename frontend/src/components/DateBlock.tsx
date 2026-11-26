import { formatDay, formatMonth } from '../lib/format'

export function DateBlock({ iso, muted }: { iso: string; muted?: boolean }) {
  return (
    <div
      className={`flex w-16 shrink-0 flex-col items-center rounded-md py-2 ${muted ? 'bg-ink/5 text-muted' : 'bg-council text-white'}`}
    >
      <span className="font-display text-2xl leading-none">{formatDay(iso)}</span>
      <span className="mt-1 text-xs">{formatMonth(iso)}</span>
    </div>
  )
}
