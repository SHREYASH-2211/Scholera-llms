import { LogOut, RefreshCw, FlaskConical } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useDemoMode } from '../../context/DemoModeContext'
import Button from '../ui/Button'

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export default function UserPanel({ onSwitchAccount, onSignOut, onOpenDemoTools }) {
  const { profile } = useAuth()
  const { isAnySimulationActive } = useDemoMode()
  if (!profile) return null
  const roleLabel = profile.role === 'professor' ? 'Professor' : 'Student'

  return (
    <section aria-label="Current user" className="space-y-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-navy-200 bg-navy-50 text-xs font-bold text-navy" aria-hidden="true">
          {getInitials(profile.full_name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-ink">{profile.full_name}</p>
            <span className="shrink-0 rounded-sm border border-navy-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-navy">
              {roleLabel}
            </span>
          </div>
          <p className="truncate text-xs text-muted">{profile.email}</p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Button
          size="sm"
          icon={FlaskConical}
          onClick={onOpenDemoTools}
          className={`justify-start ${isAnySimulationActive ? 'border-warning bg-warning-bg text-warning hover:bg-warning-bg' : ''}`}
        >
          Demonstration mode{isAnySimulationActive ? ': ON' : ''}
        </Button>
        <div className="grid grid-cols-2 gap-1.5">
          <Button size="sm" icon={RefreshCw} onClick={onSwitchAccount} className="justify-start px-2.5 text-xs">
            Switch
          </Button>
          <Button size="sm" icon={LogOut} onClick={onSignOut} className="justify-start px-2.5 text-xs">
            Log out
          </Button>
        </div>
      </div>
    </section>
  )
}
