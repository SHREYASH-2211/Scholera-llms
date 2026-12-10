import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { DatabaseZap, FlaskConical } from 'lucide-react'
import Sidebar from './Sidebar'
import { MobileBottomNav, MobileHeader } from './MobileNav'
import DemoToolsDialog from './DemoToolsDialog'
import CourseInfo from './CourseInfo'
import UserPanel from './UserPanel'
import Modal from '../ui/Modal'
import Banner, { EmptyState, LoadingBlock } from '../ui/Feedback'
import Button from '../ui/Button'
import { useAuth } from '../../context/AuthContext'
import { useCourse } from '../../context/CourseContext'
import { useDemoMode } from '../../context/DemoModeContext'
import useRealtimeCourse from '../../hooks/useRealtimeCourse'
import LiveNotices from './LiveNotices'

export default function AppShell({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { signOut, profile, isStudent } = useAuth()
  const { status, errorMessage, reload, course, announcements } = useCourse()
  const { isAnySimulationActive } = useDemoMode()
  const { notices, dismissNotice } = useRealtimeCourse({
    enabled: status === 'ready' && Boolean(course),
    userId: profile?.id,
    isStudent,
    courseId: course?.id,
    announcementIds: announcements.map((announcement) => announcement.id),
    reload,
  })
  const [isDemoToolsOpen, setIsDemoToolsOpen] = useState(false)
  const [isAccountOpen, setIsAccountOpen] = useState(false)

  const leave = async (notice) => {
    setIsAccountOpen(false)
    try {
      await signOut()
    } finally {
      navigate('/login', { replace: true, state: { notice } })
    }
  }
  const handleSignOut = () => leave('You have been logged out.')
  const handleSwitchAccount = () => leave('Signed out. Sign in with the other demonstration account to see the other perspective.')
  const openDemoTools = () => {
    setIsAccountOpen(false)
    setIsDemoToolsOpen(true)
  }

  let content = children
  if (status === 'loading') {
    content = <LoadingBlock label="Loading course content…" />
  } else if (status === 'error') {
    content = (
      <div className="mx-auto max-w-xl pt-10">
        <EmptyState
          icon={DatabaseZap}
          title="Could not load course content"
          action={<Button variant="primary" onClick={() => reload()}>Try again</Button>}
        >
          Course content could not be loaded. Check your connection or database setup, then try again.
        </EmptyState>
        <div className="mt-3">
          <Banner variant="error" title="Details">{errorMessage}</Banner>
        </div>
      </div>
    )
  } else if (!course && location.pathname !== '/courses') {
    content = (
      <div className="mx-auto max-w-xl pt-10">
        <EmptyState title="You are not enrolled in any course">
          Ask the course administrator to add this account to a course. Setup steps are in the README.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to main content
      </a>
      <Sidebar onSwitchAccount={handleSwitchAccount} onSignOut={handleSignOut} onOpenDemoTools={openDemoTools} />
      <MobileHeader />
      <div className="lg:pl-64">
        {isAnySimulationActive && (
          <div className="border-b border-warning bg-warning-bg px-4 py-2 text-sm text-warning">
            <p className="mx-auto flex max-w-5xl items-center gap-2 font-medium">
              <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
              Demonstration mode is on: failures are simulated and no cloud data is changed.
              <button type="button" onClick={() => setIsDemoToolsOpen(true)} className="ml-1 rounded underline">
                Change
              </button>
            </p>
          </div>
        )}
        <main id="main-content" className="mx-auto max-w-7xl px-4 pb-24 pt-5 sm:px-6 lg:pb-10 lg:pt-8">
          {content}
        </main>
      </div>
      <MobileBottomNav onOpenAccount={() => setIsAccountOpen(true)} />

      <Modal isOpen={isAccountOpen} onClose={() => setIsAccountOpen(false)} title="Account and course">
        <div className="space-y-5">
          <CourseInfo />
          <hr className="border-line" />
          <UserPanel onSwitchAccount={handleSwitchAccount} onSignOut={handleSignOut} onOpenDemoTools={openDemoTools} />
        </div>
      </Modal>
      <LiveNotices notices={notices} onDismiss={dismissNotice} />
      <DemoToolsDialog isOpen={isDemoToolsOpen} onClose={() => setIsDemoToolsOpen(false)} />
    </div>
  )
}
