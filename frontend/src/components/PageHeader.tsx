import type { ReactNode } from 'react'

// The split shield of the crest, laid on its side: solid council purple
// on the left, the crest's diagonal hatch on the right.
export function PageHeader({ title, lead, children }: { title: string; lead?: ReactNode; children?: ReactNode }) {
  return (
    <header className="relative overflow-hidden bg-council text-white">
      <div
        aria-hidden
        className="hatch absolute inset-y-0 right-0 w-1/3 opacity-25 [--hatch-color:white] [mask-image:linear-gradient(to_right,transparent,black_40%)]"
      />
      <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-12 sm:px-8 sm:pt-20 sm:pb-16">
        <h1 className="max-w-3xl text-4xl sm:text-title">{title}</h1>
        {lead && <p className="mt-4 max-w-2xl text-lg text-white/75">{lead}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </header>
  )
}

export function Section({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 ${className}`}>{children}</section>
}
