import { CheckCircle2, CircleDashed } from 'lucide-react'

export function StatusBadge({ status }) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm border border-success bg-success-bg px-1.5 py-0.5 text-xs font-semibold text-success">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Published
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-sm border border-dashed border-warning bg-warning-bg px-1.5 py-0.5 text-xs font-semibold text-warning">
      <CircleDashed className="h-3.5 w-3.5" aria-hidden="true" />
      Draft
    </span>
  )
}

export function NewBadge() {
  return <span className="inline-flex items-center rounded-sm bg-navy px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">New</span>
}

export function DemoBadge() {
  return <span className="inline-flex items-center rounded-sm border border-line bg-surface px-1.5 py-0.5 text-[11px] font-medium text-muted">Demo</span>
}

export function UnreadBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm bg-navy px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
      <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
      Unread
    </span>
  )
}
