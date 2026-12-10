import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LogIn } from 'lucide-react'
import BrandMark from '../components/layout/BrandMark'
import Button from '../components/ui/Button'
import Banner, { LoadingBlock } from '../components/ui/Feedback'
import { TextField } from '../components/ui/FormFields'
import { useAuth } from '../context/AuthContext'
import { DEMO_ACCOUNT_EMAILS } from '../lib/constants'
import { describeError } from '../lib/format'

export default function LoginPage() {
  const { session, profile, isLoading, profileError, signIn, signOut } = useAuth()
  const location = useLocation()
  const notice = location.state?.notice

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  if (isLoading) return <LoadingBlock label="Checking your session…" />
  if (session && profile) return <Navigate to={profile.role === 'student' ? '/courses' : '/modules'} replace />

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting) return // prevents duplicate submissions
    setIsSubmitting(true)
    setErrorMessage('')
    try {
      await signIn(email.trim(), password)
    } catch (error) {
      const message = describeError(error)
      setErrorMessage(/invalid login credentials/i.test(message) ? 'The email or password is incorrect.' : message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <BrandMark />
        </div>
        <div className="rounded border border-line bg-white p-6">
          <h1 className="text-lg font-semibold text-ink">Sign in</h1>
          <p className="mb-4 mt-1 text-sm text-muted">Use your university account to open your course.</p>

          {notice && !errorMessage && <div className="mb-4"><Banner variant="info">{notice}</Banner></div>}
          {session && profileError && (
            <div className="mb-4">
              <Banner variant="error" title="This account cannot use Scholera" action={<Button size="sm" onClick={signOut}>Sign out</Button>}>
                {profileError}
              </Banner>
            </div>
          )}
          {errorMessage && <div className="mb-4"><Banner variant="error">{errorMessage}</Banner></div>}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate={false}>
            <TextField label="Email" type="email" name="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} />
            <TextField label="Password" type="password" name="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <Button type="submit" variant="primary" icon={LogIn} isLoading={isSubmitting} className="w-full">
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>

        <div className="mt-4 rounded border border-line bg-white p-4 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-ink">Reviewing this prototype?</p>
          <p className="mt-1">
            Two demonstration accounts exist, one professor and one student. Your role is read from the database after you sign in; there is no role selector. Passwords are supplied separately and are not stored in this app.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => setEmail(DEMO_ACCOUNT_EMAILS.professor)} className="min-h-9 rounded border border-line px-2.5 text-ink hover:bg-surface">
              Fill professor email
            </button>
            <button type="button" onClick={() => setEmail(DEMO_ACCOUNT_EMAILS.student)} className="min-h-9 rounded border border-line px-2.5 text-ink hover:bg-surface">
              Fill student email
            </button>
          </div>
          <p className="mt-2">Accounts are created by the course administrator. There is no public registration.</p>
        </div>
      </div>
    </div>
  )
}
