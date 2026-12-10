import { LogOut, RefreshCw, FlaskConical } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useDemoMode } from '../../context/DemoModeContext'
import Button from '../ui/Button'

export default function UserPanel({ onSwitchAccount, onSignOut, onOpenDemoTools }) {
  const { profile } = useAuth()
  const { isAnySimulationActive } = useDemoMode()
  if (!profile) return null
  const roleLabel = profile.role === 'professor' ? 'Professor' : 'Student'

  return (
    <section aria-label="Current user" className="space-y-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{profile.full_name}</p>
        <p className="text-xs font-medium text-navy">{roleLabel} view</p>
        <p className="truncate text-xs text-muted">{profile.email}</p>
      </div>
      <div className="flex flex-col gap-2">
        <Button size="sm" icon={FlaskConical} onClick={onOpenDemoTools} className="justify-start">
          Demonstration mode{isAnySimulationActive ? ': ON' : ''}
        </Button>
        <Button size="sm" icon={RefreshCw} onClick={onSwitchAccount} className="justify-start">
          Switch account
        </Button>
        <Button size="sm" icon={LogOut} onClick={onSignOut} className="justify-start">
          Log out
        </Button>
      </div>
    </section>
  )
}
