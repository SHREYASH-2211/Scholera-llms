import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Megaphone, Plus } from 'lucide-react'
import { useCourse } from '../../context/CourseContext'
import { EmptyState } from '../ui/Feedback'
import Button from '../ui/Button'
import { ConfirmDialog } from '../ui/Modal'
import { StatusBadge } from '../ui/Badges'
import AnnouncementEditor from './AnnouncementEditor'
import { formatDate, pluralise } from '../../lib/format'

export default function ProfessorAnnouncementsView() {
  const { course, announcements, modules, accountCounts, reload } = useCourse()
  const [session, setSession] = useState(null) // { key, id }
  const [listFilter, setListFilter] = useState('all')
  const [pendingSession, setPendingSession] = useState(null)
  const isEditorDirty = useRef(false)
  const sessionCounter = useRef(0)
  const hasSelectedInitialAnnouncement = useRef(false)

  const publishedModules = useMemo(() => modules.filter((module) => module.status === 'published'), [modules])
  const modulesById = useMemo(() => new Map(modules.map((module) => [module.id, module])), [modules])
  const actualStudentCount = accountCounts?.student_accounts ?? 0
  const studentCountLabel = `${pluralise(actualStudentCount, 'enrolled student account')} with an email address`

  const drafts = announcements.filter((announcement) => announcement.status === 'draft')
  const published = announcements.filter((announcement) => announcement.status === 'published')
  const visible = (listFilter === 'drafts' ? drafts : listFilter === 'published' ? published : [...drafts, ...published])

  useEffect(() => {
    if (hasSelectedInitialAnnouncement.current || !announcements.length) return
    hasSelectedInitialAnnouncement.current = true
    if (!window.matchMedia('(min-width: 1024px)').matches) return
    const latest = [...announcements].sort((a, b) => {
      const aTime = new Date(a.published_at || a.updated_at || a.created_at).getTime()
      const bTime = new Date(b.published_at || b.updated_at || b.created_at).getTime()
      return bTime - aTime
    })[0]
    openSession(latest.id)
  }, [announcements])

  const refresh = useCallback(() => reload({ silent: true }), [reload])
  const handleDirtyChange = useCallback((isDirty) => {
    isEditorDirty.current = isDirty
  }, [])

  const openSession = (id) => {
    sessionCounter.current += 1
    const next = { key: `${id ?? 'new'}-${sessionCounter.current}`, id }
    if (isEditorDirty.current) {
      setPendingSession(next)
      return
    }
    setSession(next)
  }

  const closeSession = () => {
    isEditorDirty.current = false
    setSession(null)
  }

  return (
    <div>
      <header className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{course.code} · {course.title}</p>
          <h1 className="mt-0.5 text-2xl font-semibold text-ink">Announcements</h1>
          <p className="mt-0.5 text-sm tabular-nums text-muted">
            {pluralise(published.length, 'published announcement')} · {pluralise(drafts.length, 'draft')}
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => openSession(null)}>
          New announcement
        </Button>
      </header>

      {announcements.length === 0 && !session ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          action={
            <Button variant="primary" icon={Plus} onClick={() => openSession(null)}>
              Write the first announcement
            </Button>
          }
        >
          Announcements appear in Scholera and are emailed to the students enrolled in this course.
        </EmptyState>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <section aria-label="Announcement list" className={session ? 'hidden lg:block' : ''}>
            <div role="group" aria-label="Filter announcements" className="mb-2.5 flex gap-1.5">
              {[
                { value: 'all', label: `All (${announcements.length})` },
                { value: 'drafts', label: `Drafts (${drafts.length})` },
                { value: 'published', label: `Published (${published.length})` },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={listFilter === option.value}
                  onClick={() => setListFilter(option.value)}
                  className={`min-h-11 rounded border px-2.5 text-sm font-medium tabular-nums sm:min-h-8 sm:text-[13px] ${
                    listFilter === option.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy-200 hover:bg-navy-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {visible.length === 0 ? (
              <p className="rounded border border-dashed border-line bg-white px-3 py-6 text-center text-sm text-muted">Nothing in this view.</p>
            ) : (
              <ul className="space-y-2">
                {visible.map((announcement) => {
                  const linkedModule = announcement.module_id ? modulesById.get(announcement.module_id) : null
                  const isSelected = session?.id === announcement.id
                  return (
                    <li key={announcement.id}>
                      <button
                        type="button"
                        onClick={() => openSession(announcement.id)}
                        aria-current={isSelected ? 'true' : undefined}
                        className={`w-full rounded border border-l-4 px-3.5 py-3 text-left transition-colors ${
                          isSelected ? 'border-navy bg-navy-50' : 'border-line bg-white hover:bg-surface'
                        } ${announcement.status === 'draft' ? 'border-l-warning' : 'border-l-navy'}`}
                      >
                        <span className="flex flex-wrap items-center gap-2 text-xs tabular-nums text-muted">
                          <StatusBadge status={announcement.status} />
                          <span>{announcement.status === 'published' ? formatDate(announcement.published_at) : `Edited ${formatDate(announcement.updated_at)}`}</span>
                        </span>
                        <span className="mt-1.5 block text-sm font-semibold leading-snug text-ink">{announcement.title}</span>
                        {announcement.body && (
                          <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">{announcement.body}</span>
                        )}
                        {linkedModule && (
                          <span className="mt-1.5 inline-block rounded-sm border border-navy-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-navy">
                            Week {linkedModule.week_number} · {linkedModule.title}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <div className={session ? '' : 'hidden lg:block'}>
            {session ? (
              <AnnouncementEditor
                key={session.key}
                course={course}
                studentCountLabel={studentCountLabel}
                initialAnnouncement={announcements.find((announcement) => announcement.id === session.id) ?? null}
                publishedModules={publishedModules}
                onBack={closeSession}
                onIdChange={(id) => setSession((current) => (current ? { ...current, id } : current))}
                onChanged={refresh}
                onDeleted={closeSession}
                onDirtyChange={handleDirtyChange}
              />
            ) : (
              <div className="rounded border border-dashed border-line bg-white px-6 py-12 text-center text-sm text-muted">
                Select an announcement to read or edit it, or create a new one.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingSession)}
        onClose={() => setPendingSession(null)}
        onConfirm={() => {
          isEditorDirty.current = false
          setSession(pendingSession)
          setPendingSession(null)
        }}
        title="Discard unsaved changes?"
        confirmLabel="Discard changes"
        isDanger
        message="The announcement you are editing has changes that are not saved as a draft. Switching will discard them."
      />
    </div>
  )
}
