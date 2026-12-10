import { BookOpen } from 'lucide-react'
import { formatDateTime } from '../../lib/format'

/** Renders an announcement the way students see it. Used for the professor's preview. */
export default function AnnouncementPreview({ courseCode, title, body, publishedAt, linkedModule }) {
  return (
    <article className="rounded border border-line bg-white p-4">
      <p className="text-xs tabular-nums text-muted">
        {courseCode} · {publishedAt ? formatDateTime(publishedAt) : 'Not published yet'}
      </p>
      <h3 className="mt-1 text-lg font-semibold leading-snug text-ink">{title.trim() || 'Untitled announcement'}</h3>
      <div className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{body.trim() || 'No message written yet.'}</div>
      {linkedModule && (
        <div className="mt-3.5 inline-flex items-center gap-2 rounded border border-navy-200 bg-navy-50 px-3 py-2 text-sm font-medium text-navy">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Linked module: Week {linkedModule.week_number} · {linkedModule.title}</span>
        </div>
      )}
    </article>
  )
}
