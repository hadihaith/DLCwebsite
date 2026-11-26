import { Menu, X } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { LinkButton } from './ui'
import { asset } from '../lib/assets'

const LINKS = [
  { to: '/members', label: 'Members' },
  { to: '/deans-list', label: "Dean's List" },
  { to: '/events', label: 'Events' },
  { to: '/resources', label: 'Resources' },
  { to: '/contact', label: 'Contact' },
]

export function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { isCouncil } = useAuth()
  const close = () => setOpen(false)

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-3">
          <img src={asset('brand/dlc-crest.png')} alt="" className="size-10" />
          <span className="font-display text-lg leading-tight text-council">Dean's List Council</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `relative rounded-md px-3 py-2 text-sm transition-colors ${isActive ? 'text-council' : 'text-muted hover:text-ink'}`
              }
            >
              {({ isActive }) => (
                <>
                  {link.label}
                  {isActive && (
                    <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-[13px] h-0.5 bg-council" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <LinkButton to={isCouncil ? '/portal' : '/login'} variant="quiet">
            {isCouncil ? 'Portal' : 'Member sign in'}
          </LinkButton>
          <LinkButton to="/apply">Apply to join</LinkButton>
        </div>

        <button
          className="rounded-md p-2 text-council lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Main"
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-ink/10 lg:hidden"
          >
            <ul className="flex flex-col px-5 py-3">
              {[{ to: '/', label: 'Home' }, ...LINKS].map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end
                    onClick={close}
                    className={({ isActive }) =>
                      `block border-b border-ink/5 py-3 font-display text-xl ${isActive ? 'text-council' : 'text-ink'}`
                    }
                  >
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="flex gap-2 px-5 pb-5" onClick={close}>
              <LinkButton to="/apply" className="flex-1">
                Apply to join
              </LinkButton>
              <LinkButton to={isCouncil ? '/portal' : '/login'} variant="secondary" className="flex-1">
                {isCouncil ? 'Portal' : 'Member sign in'}
              </LinkButton>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
