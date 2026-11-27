import { asset } from '../lib/assets'

// The full-resolution crest on a white disc, so it stays sharp at any size
// and reads on the dark purple panels.
export function CrestBadge({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-white ${className}`}>
      <img src={asset('brand/dlc-crest.png')} alt="" className="size-[78%]" />
    </span>
  )
}
