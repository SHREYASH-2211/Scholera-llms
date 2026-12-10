import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { DemoModeProvider } from './context/DemoModeContext'
import { CourseProvider } from './context/CourseContext'
import AppShell from './components/layout/AppShell'
import { LoadingBlock } from './components/ui/Feedback'
import Banner from './components/ui/Feedback'
import Button from './components/ui/Button'
import LoginPage from './pages/LoginPage'
import ModulesPage from './pages/ModulesPage'
import AnnouncementsPage from './pages/AnnouncementsPage'
import MyCoursesPage from './pages/MyCoursesPage'
import SetupRequiredPage from './pages/SetupRequiredPage'
import { isSupabaseConfigured } from './lib/supabaseClient'

function ProtectedLayout() {
  const { session, profile, isLoading, profileError, signOut } = useAuth()

  if (isLoading) return <LoadingBlock label="Checking your session…" />
  if (!session) return <Navigate to="/login" replace />
  if (!profile) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <Banner variant="error" title="This account cannot use Scholera" action={<Button size="sm" onClick={signOut}>Sign out</Button>}>
          {profileError || 'No profile was found for this account.'}
        </Banner>
      </div>
    )
  }
  return (
    <CourseProvider>
      <AppShell>
        <Outlet />
      </AppShell>
    </CourseProvider>
  )
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupRequiredPage />
  return (
    <BrowserRouter>
      <AuthProvider>
        <DemoModeProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ProtectedLayout />}>
              <Route path="/courses" element={<MyCoursesPage />} />
              <Route path="/modules" element={<ModulesPage />} />
              <Route path="/announcements" element={<AnnouncementsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/courses" replace />} />
          </Routes>
        </DemoModeProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
