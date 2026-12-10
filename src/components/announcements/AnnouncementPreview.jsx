import { Link2 } from 'lucide-react'
import { formatDateTime } from '../../lib/format'

/** Renders an announcement the way students see it. Used for the professor's preview. */
export default function AnnouncementPreview({ courseCode, title, body, publishedAt, linkedModule }) {
  return (
    <article className="rounded border border-line bg-white p-4">
      <p className="text-xs text-muted">
        {courseCode} · {publishedAt ? formatDateTime(publishedAt) : 'Not published yet'}
      </p>
      <h3 className="mt-1 text-lg font-semibold leading-snug text-ink">{title.trim() || 'Untitled announcement'}</h3>
      <div className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{body.trim() || 'No message written yet.'}</div>
      {linkedModule && (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-navy">
          <Link2 className="h-4 w-4" aria-hidden="true" />
          Linked module: Week {linkedModule.week_number} · {linkedModule.title}
        </p>
      )}
    </article>
  )
}
