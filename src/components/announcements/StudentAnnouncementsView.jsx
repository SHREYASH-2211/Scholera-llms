import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCheck, ChevronRight, Megaphone, Search, SearchX, X } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCourse } from '../../context/CourseContext'
import { markAnnouncementRead, markAnnouncementUnread, markAnnouncementsRead } from '../../services/announcementService'
import { describeError, formatDateTime, pluralise } from '../../lib/format'
import Banner, { EmptyState } from '../ui/Feedback'
import Button from '../ui/Button'
import { UnreadBadge } from '../ui/Badges'

export default function StudentAnnouncementsView() {
  const { profile } = useAuth()
  const { course, announcements, modules, readAnnouncementIds, setReadAnnouncementIds } = useCourse()
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  const modulesById = useMemo(() => new Map(modules.map((module) => [module.id, module])), [modules])
  const published = useMemo(
    () => announcements.filter((announcement) => announcement.status === 'published').sort((a, b) => b.published_at.localeCompare(a.published_at)),
    [announcements],
  )
  const unreadCount = published.filter((announcement) => !readAnnouncementIds.has(announcement.id)).length

  const visible = published.filter((announcement) => {
    if (filter === 'unread' && readAnnouncementIds.has(announcement.id)) return false
    const needle = query.trim().toLowerCase()
    return !needle || `${announcement.title} ${announcement.body}`.toLowerCase().includes(needle)
  })

  /** Optimistic update, rolled back (with a message) if Supabase rejects the change. */
  const changeReadState = async (announcementIds, shouldBeRead) => {
    const previous = readAnnouncementIds
    const next = new Set(previous)
    announcementIds.forEach((id) => (shouldBeRead ? next.add(id) : next.delete(id)))
    setReadAnnouncementIds(next)
    setErrorMessage('')
    try {
      if (shouldBeRead) {
        await (announcementIds.length === 1 ? markAnnouncementRead(announcementIds[0], profile.id) : markAnnouncementsRead(announcementIds, profile.id))
      } else {
        await markAnnouncementUnread(announcementIds[0], profile.id)
      }
    } catch (error) {
      setReadAnnouncementIds(previous)
      setErrorMessage(`Could not update read status. ${describeError(error)}`)
    }
  }

  const handleToggleExpanded = (announcement) => {
    const willExpand = expandedId !== announcement.id
    setExpandedId(willExpand ? announcement.id : null)
    if (willExpand && !readAnnouncementIds.has(announcement.id)) changeReadState([announcement.id], true)
  }

  const unreadIds = published.filter((announcement) => !readAnnouncementIds.has(announcement.id)).map((announcement) => announcement.id)

  return (
    <div>
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-ink">Announcements</h1>
          <p className="text-sm text-muted">
            {course.code} · {pluralise(published.length, 'announcement')} · {unreadCount} unread
          </p>
        </div>
        {unreadCount > 0 && (
          <Button icon={CheckCheck} onClick={() => changeReadState(unreadIds, true)}>
            Mark all as read
          </Button>
        )}
      </header>

      {published.length > 0 && (
        <div className="space-y-2">
          <div className="relative">
            <label htmlFor="announcement-search" className="sr-only">
              Search announcements
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              id="announcement-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search announcements"
              autoComplete="off"
              className="min-h-12 w-full rounded border border-line bg-white pl-10 pr-11 text-base text-ink placeholder:text-muted focus:border-navy sm:min-h-10 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-ink sm:h-9 sm:w-9">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
          <div role="group" aria-label="Filter announcements" className="flex gap-2">
            {[
              { value: 'all', label: `All (${published.length})` },
              { value: 'unread', label: `Unread (${unreadCount})` },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`min-h-11 rounded border px-3 text-sm font-medium sm:min-h-8 sm:text-[13px] ${filter === option.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:bg-navy-50'}`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 space-y-2">
        {errorMessage && <Banner variant="error" onDismiss={() => setErrorMessage('')}>{errorMessage}</Banner>}

        {published.length === 0 && (
          <EmptyState icon={Megaphone} title="No announcements yet">
            When your professor posts an announcement for {course.code}, it will appear here.
          </EmptyState>
        )}

        {published.length > 0 && visible.length === 0 && (
          <EmptyState
            icon={filter === 'unread' && !query ? CheckCheck : SearchX}
            title={filter === 'unread' && !query ? 'You are all caught up' : 'No announcements match your search'}
            action={
              <Button
                onClick={() => {
                  setQuery('')
                  setFilter('all')
                }}
              >
                Show all announcements
              </Button>
            }
          >
            {filter === 'unread' && !query ? 'There are no unread announcements.' : 'Try different words or clear the search.'}
          </EmptyState>
        )}

        <p role="status" className="sr-only">
          {visible.length} announcements shown
        </p>

        {visible.map((announcement) => {
          const isRead = readAnnouncementIds.has(announcement.id)
          const isExpanded = expandedId === announcement.id
          const linkedModule = announcement.module_id ? modulesById.get(announcement.module_id) : null
          return (
            <article key={announcement.id} aria-label={announcement.title} className={`rounded border border-l-4 border-line bg-white ${isRead ? 'border-l-line' : 'border-l-navy'}`}>
              <h2>
                <button type="button" onClick={() => handleToggleExpanded(announcement)} aria-expanded={isExpanded} className="flex w-full items-start gap-3 px-3 py-3 text-left hover:bg-surface">
                  <ChevronRight className={`mt-0.5 h-5 w-5 shrink-0 text-navy ${isExpanded ? 'rotate-90' : ''}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      {isRead ? <span>Read</span> : <UnreadBadge />}
                      <span>{formatDateTime(announcement.published_at)}</span>
                    </span>
                    <span className={`mt-1 block text-base leading-snug text-ink ${isRead ? 'font-medium' : 'font-bold'}`}>{announcement.title}</span>
                    {!isExpanded && <span className="mt-1 line-clamp-2 block text-sm font-normal text-muted">{announcement.body}</span>}
                  </span>
                </button>
              </h2>
              {isExpanded && (
                <div className="border-t border-line px-3 py-3 pl-11">
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{announcement.body}</p>
                  {linkedModule && (
                    <p className="mt-3">
                      <Link to={`/modules?module=${linkedModule.id}`} className="inline-flex min-h-11 items-center gap-1.5 rounded border border-navy px-3 text-sm font-medium text-navy hover:bg-navy-50 sm:min-h-9">
                        View materials · Week {linkedModule.week_number}: {linkedModule.title}
                      </Link>
                    </p>
                  )}
                  {announcement.module_id && !linkedModule && <p className="mt-3 text-xs text-muted">The linked module is not currently available.</p>}
                  <div className="mt-3">
                    <Button size="sm" onClick={() => changeReadState([announcement.id], !isRead)}>
                      {isRead ? 'Mark as unread' : 'Mark as read'}
                    </Button>
                  </div>
                </div>
              )}
              {!isExpanded && !isRead && (
                <div className="px-3 pb-3 pl-11">
                  <Button size="sm" onClick={() => changeReadState([announcement.id], true)} aria-label={`Mark "${announcement.title}" as read`}>
                    Mark as read
                  </Button>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
