import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle, X } from 'lucide-react'

const BANNER_STYLES = {
  info: { classes: 'border-navy-200 border-l-navy bg-navy-50 text-ink', iconClass: 'text-navy', Icon: Info, label: 'Information' },
  success: { classes: 'border-line border-l-success bg-success-bg text-ink', iconClass: 'text-success', Icon: CheckCircle2, label: 'Success' },
  warning: { classes: 'border-line border-l-warning bg-warning-bg text-ink', iconClass: 'text-warning', Icon: AlertTriangle, label: 'Warning' },
  error: { classes: 'border-line border-l-danger bg-danger-bg text-ink', iconClass: 'text-danger', Icon: XCircle, label: 'Error' },
}

/** Status is carried by an icon and a text label as well as colour. */
export default function Banner({ variant = 'info', title, children, onDismiss, action }) {
  const { classes, iconClass, Icon, label } = BANNER_STYLES[variant]
  return (
    <div role={variant === 'error' ? 'alert' : 'status'} className={`flex items-start gap-3 rounded border border-l-4 px-3.5 py-3 text-sm ${classes}`}>
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconClass}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title && (
          <p className="font-semibold">
            <span className="sr-only">{label}: </span>
            {title}
          </p>
        )}
        {!title && <span className="sr-only">{label}: </span>}
        {children && <div className={title ? 'mt-0.5 leading-relaxed' : 'leading-relaxed'}>{children}</div>}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label="Dismiss message" className="-m-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded text-muted hover:bg-white hover:text-ink">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

export function Spinner({ label = 'Loading' }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-muted">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </span>
  )
}

export function LoadingBlock({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" aria-busy="true">
      <Spinner label={label} />
    </div>
  )
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="rounded border border-dashed border-line bg-white px-6 py-10 text-center">
      {Icon && <Icon className="mx-auto mb-3 h-8 w-8 text-muted" aria-hidden="true" />}
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {children && <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  )
}

/** Determinate when `percent` is a number; indeterminate (no invented percentage) when it is null. */
export function ProgressBar({ percent, label }) {
  const isDeterminate = typeof percent === 'number'
  return (
    <div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isDeterminate ? percent : undefined}
        className="h-1.5 w-full overflow-hidden rounded-sm bg-navy-100"
      >
        {isDeterminate ? (
          <div className="h-full bg-navy" style={{ width: `${percent}%` }} />
        ) : (
          <div className="h-full w-1/3 animate-pulse bg-navy" />
        )}
      </div>
    </div>
  )
}
