import { Link } from 'react-router-dom'
import { Bell, X } from 'lucide-react'

/** Subtle, non-blocking notices. They never take focus or cover the course content. */
export default function LiveNotices({ notices, onDismiss }) {
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed bottom-20 left-3 right-3 z-40 flex flex-col gap-2 sm:left-auto sm:w-80 lg:bottom-4 lg:right-4">
      {notices.map((notice) => (
        <div key={notice.id} className="pointer-events-auto flex items-start gap-2.5 rounded border border-line border-l-4 border-l-navy bg-white px-3 py-2.5 text-sm shadow">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="break-words text-ink">{notice.message}</p>
            <Link to={notice.to} onClick={() => onDismiss(notice.id)} className="mt-0.5 inline-block min-h-6 text-xs font-medium text-navy underline">
              View
            </Link>
          </div>
          <button type="button" onClick={() => onDismiss(notice.id)} aria-label="Dismiss notification" className="-m-2 flex h-10 w-10 items-center justify-center rounded text-muted hover:text-ink">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}
