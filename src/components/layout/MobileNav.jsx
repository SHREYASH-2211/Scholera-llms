import { NavLink } from 'react-router-dom'
import { UserCircle } from 'lucide-react'
import { navigationItems } from './Sidebar'
import { useCourse } from '../../context/CourseContext'
import { useAuth } from '../../context/AuthContext'
import BrandMark from './BrandMark'

export function MobileHeader() {
  const { course } = useCourse()
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-navy-dark bg-navy px-4 text-white lg:hidden">
      <BrandMark inverted />
      {course && (
        <div className="flex items-center gap-2 text-right text-xs leading-tight">
          <span className="rounded-sm border border-navy-200 bg-navy-dark px-1.5 py-0.5 font-semibold tracking-wide text-white">
            {course.code}
          </span>
          <span className="tabular-nums text-navy-100">
            Wk {course.current_week}/{course.total_weeks}
          </span>
        </div>
      )}
    </header>
  )
}

export function MobileBottomNav({ onOpenAccount }) {
  const { unreadAnnouncementCount } = useCourse()
  const { isStudent } = useAuth()
  const items = navigationItems(isStudent, unreadAnnouncementCount)
  const itemClasses = 'relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] font-medium'

  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-white lg:hidden">
      {items.map(({ to, label, Icon, badge }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `${itemClasses} ${isActive ? 'border-t-2 border-navy bg-navy-50 font-semibold text-navy' : 'border-t-2 border-transparent text-muted'}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
          {label}
          {badge && (
            <span className="absolute right-[20%] top-1 rounded-sm bg-navy px-1 text-[10px] font-bold tabular-nums text-white">
              {badge}
              <span className="sr-only"> unread</span>
            </span>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={onOpenAccount} className={`${itemClasses} border-t-2 border-transparent text-muted`}>
        <UserCircle className="h-5 w-5" aria-hidden="true" />
        Account
      </button>
    </nav>
  )
}
