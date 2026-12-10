import { NavLink } from 'react-router-dom'
import { BookOpen, LayoutDashboard, Megaphone } from 'lucide-react'
import BrandMark from './BrandMark'
import CourseInfo from './CourseInfo'
import UserPanel from './UserPanel'
import { useCourse } from '../../context/CourseContext'
import { useAuth } from '../../context/AuthContext'

export function navigationItems(isStudent, unreadCount) {
  return [
    { to: '/courses', label: 'My Courses', Icon: LayoutDashboard },
    { to: '/modules', label: 'Modules', Icon: BookOpen },
    { to: '/announcements', label: 'Announcements', Icon: Megaphone, badge: isStudent && unreadCount > 0 ? unreadCount : null },
  ]
}

export default function Sidebar({ onSwitchAccount, onSignOut, onOpenDemoTools }) {
  const { unreadAnnouncementCount } = useCourse()
  const { isStudent } = useAuth()
  const items = navigationItems(isStudent, unreadAnnouncementCount)

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-white lg:flex">
      <div className="border-b border-navy-dark bg-navy px-4 py-3.5">
        <BrandMark inverted showSubtitle />
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <CourseInfo />
        <nav aria-label="Course navigation">
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">Navigation</p>
          <ul className="space-y-1">
            {items.map(({ to, label, Icon, badge }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    `flex min-h-10 items-center gap-2.5 rounded border-l-4 px-3 text-sm font-medium focus-visible:outline-offset-2 ${
                      isActive ? 'border-navy bg-navy-50 font-semibold text-navy' : 'border-transparent text-ink hover:bg-surface'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {badge && (
                    <span className="rounded-sm bg-navy px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-white">
                      {badge}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-line bg-surface px-4 py-3.5">
        <UserPanel onSwitchAccount={onSwitchAccount} onSignOut={onSignOut} onOpenDemoTools={onOpenDemoTools} />
      </div>
    </aside>
  )
}
