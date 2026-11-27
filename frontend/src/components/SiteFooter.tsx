import { Link } from 'react-router-dom'
import { CrestBadge } from './CrestBadge'
import { SocialLinks } from './SocialLinks'
import { asset } from '../lib/assets'

const YEAR = new Date().getFullYear()

export function SiteFooter() {
  return (
    <footer className="bg-council-deep text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <CrestBadge className="size-12" />
            <p className="font-display text-2xl text-white">Dean's List Council</p>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Honor students of the College of Business Administration at Kuwait University, serving the college since 1998.
          </p>
          <SocialLinks className="mt-6 text-white" />
        </div>

        <nav aria-label="Footer">
          <p className="font-display text-lg text-white">Visit</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" to="/deans-list">Dean's List</Link></li>
            <li><Link className="hover:text-white" to="/events">Events</Link></li>
            <li><Link className="hover:text-white" to="/resources/student-guide">Student guides</Link></li>
            <li><Link className="hover:text-white" to="/contact">Ask the council</Link></li>
          </ul>
        </nav>

        <a href="https://www.ku.edu.kw/" target="_blank" rel="noreferrer" className="flex items-start gap-4 self-start rounded-lg border border-white/15 p-4 transition-colors hover:border-white/40">
          <img src={asset('brand/ku.png')} alt="" className="size-12 rounded bg-white p-1" />
          <span className="text-sm">
            <span className="block text-white">Kuwait University</span>
            College of Business Administration
          </span>
        </a>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-xs text-white/50 sm:px-8">
          © {YEAR} Dean's List Council, Kuwait University
        </p>
      </div>
    </footer>
  )
}
