import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CrestBadge } from './CrestBadge'

const PORTAL_AREAS = ['Membership applications', 'Events and attendance', "Dean's lists and student rankings", 'Council members']

interface Props {
  title: string
  lead: ReactNode
  children: ReactNode
}

// Shared frame for sign in, account requests and account status.
export function AuthShell({ title, lead, children }: Props) {
  return (
    <div className="grid min-h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-council-deep text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          aria-hidden
          className="hatch absolute inset-y-0 right-0 w-2/5 opacity-20 [--hatch-color:white] [mask-image:linear-gradient(to_right,transparent,black_60%)]"
        />
        <div className="relative">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 140, damping: 18 }}
          >
            <CrestBadge className="size-28 shadow-[0_20px_50px_-15px_rgb(0_0_0/0.6)]" />
          </motion.div>
          <p className="mt-10 font-display text-4xl leading-tight">Members portal</p>
          <p className="mt-3 max-w-sm text-white/70">Where the council runs its work:</p>
          <ul className="mt-5 space-y-2.5 text-white/85">
            {PORTAL_AREAS.map((area) => (
              <li key={area} className="flex items-center gap-3">
                <span aria-hidden className="h-px w-5 bg-laurel" />
                {area}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/50">
          Dean's List Council, College of Business Administration, Kuwait University
        </p>
      </aside>

      <div className="flex items-center justify-center px-5 py-12 sm:py-16">
        <div className="w-full max-w-sm">
          <CrestBadge className="mb-8 size-16 border border-council/15 lg:hidden" />
          <h1 className="text-4xl text-council">{title}</h1>
          <div className="mt-2 text-muted">{lead}</div>
          <div className="mt-8">{children}</div>
          <Link to="/" className="mt-10 inline-block text-sm text-muted hover:text-council">
            Back to the website
          </Link>
        </div>
      </div>
    </div>
  )
}
