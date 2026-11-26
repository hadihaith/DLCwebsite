import { CalendarDays, FileSpreadsheet, Inbox, LayoutGrid, ListOrdered, LogOut, MessagesSquare, Search, Users } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { ROLE_LABELS } from '../../lib/council'

interface Item {
  to: string
  label: string
  icon: ReactNode
  show: boolean
}

export default function PortalLayout() {
  const { profile, isOfficer, isPresident, signOut } = useAuth()
  const icon = 'size-4 shrink-0'
  const items: Item[] = [
    { to: '/portal', label: 'Overview', icon: <LayoutGrid className={icon} />, show: true },
    { to: '/portal/applications', label: 'Applications', icon: <Inbox className={icon} />, show: true },
    { to: '/portal/events', label: 'Events', icon: <CalendarDays className={icon} />, show: true },
    { to: '/portal/student-search', label: 'Student search', icon: <Search className={icon} />, show: true },
    { to: '/portal/deans-list', label: "Dean's lists", icon: <ListOrdered className={icon} />, show: isOfficer },
    { to: '/portal/merged-list', label: 'Merged list', icon: <FileSpreadsheet className={icon} />, show: isPresident },
    { to: '/portal/members', label: 'Members', icon: <Users className={icon} />, show: true },
    { to: '/portal/contact', label: 'Contact settings', icon: <MessagesSquare className={icon} />, show: isOfficer },
  ]

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[14rem_1fr] lg:py-12">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="hidden border-b border-ink/10 pb-5 lg:block">
          <p className="font-display text-xl text-council">
            {profile?.first_name} {profile?.last_name}
          </p>
          <p className="text-sm text-muted">{profile?.is_admin ? 'Administrator' : profile && ROLE_LABELS[profile.role]}</p>
        </div>
        <nav aria-label="Portal" className="-mx-5 overflow-x-auto px-5 lg:mx-0 lg:mt-4 lg:px-0">
          <ul className="flex gap-1 lg:flex-col">
            {items
              .filter((i) => i.show)
              .map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/portal'}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-md px-3 py-2 text-sm whitespace-nowrap transition-colors ${
                        isActive ? 'bg-council text-white' : 'text-ink/75 hover:bg-council-soft hover:text-council'
                      }`
                    }
                  >
                    {item.icon}
                    {item.label}
                  </NavLink>
                </li>
              ))}
            <li className="lg:mt-4 lg:border-t lg:border-ink/10 lg:pt-4">
              <button
                onClick={signOut}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm whitespace-nowrap text-muted hover:bg-ink/5 hover:text-ink"
              >
                <LogOut className={icon} /> Sign out
              </button>
            </li>
          </ul>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
