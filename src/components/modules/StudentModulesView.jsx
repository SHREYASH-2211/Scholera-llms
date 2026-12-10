import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronsDownUp, ChevronsUpDown, FileSearch, Inbox } from 'lucide-react'
import { useCourse } from '../../context/CourseContext'
import useExpandedModules from '../../hooks/useExpandedModules'
import useMaterialActions from '../../hooks/useMaterialActions'
import { filterMaterials, groupByModule } from '../../lib/materialFilters'
import { isRecent, pluralise } from '../../lib/format'
import Banner, { EmptyState } from '../ui/Feedback'
import Button from '../ui/Button'
import MaterialToolbar from './MaterialToolbar'
import MaterialList from './MaterialList'
import PreviewDialog from './PreviewDialog'
import StudentModuleCard from './StudentModuleCard'

const RECENT_PREVIEW_COUNT = 3

export default function StudentModulesView() {
  const { course, modules, materials } = useCourse()
  const actions = useMaterialActions()
  const [searchParams, setSearchParams] = useSearchParams()
  const { expandedIds, toggle, expand, expandAll, collapseAll } = useExpandedModules()

  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [showAllRecent, setShowAllRecent] = useState(false)
  const [scrollTargetId, setScrollTargetId] = useState(null)
  const hasSetInitialExpansion = useRef(false)

  const publishedModules = useMemo(() => modules.filter((module) => module.status === 'published'), [modules])
  const modulesById = useMemo(() => new Map(publishedModules.map((module) => [module.id, module])), [publishedModules])
  const materialsByModule = useMemo(() => groupByModule(materials), [materials])
  const currentWeekModule = publishedModules.find((module) => module.week_number === course.current_week)

  const isSearching = query.trim() !== '' || typeFilter !== 'all'
  const searchResults = useMemo(() => (isSearching ? filterMaterials(materials, modulesById, query, typeFilter) : []), [isSearching, materials, modulesById, query, typeFilter])
  const recentMaterials = useMemo(
    () => materials.filter((material) => isRecent(material.created_at)).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [materials],
  )
  const typeCounts = useMemo(() => {
    const counts = { all: materials.length }
    for (const material of materials) counts[material.file_type] = (counts[material.file_type] ?? 0) + 1
    return counts
  }, [materials])

  // Open the current week by default, or the module named in the link from an announcement.
  useEffect(() => {
    const linkedModuleId = searchParams.get('module')
    if (linkedModuleId) {
      if (modulesById.has(linkedModuleId)) {
        expand(linkedModuleId)
        setScrollTargetId(linkedModuleId)
      }
      setSearchParams({}, { replace: true })
      hasSetInitialExpansion.current = true
      return
    }
    if (!hasSetInitialExpansion.current && currentWeekModule) {
      hasSetInitialExpansion.current = true
      expand(currentWeekModule.id)
    }
  }, [searchParams, modulesById, currentWeekModule, expand, setSearchParams])

  useEffect(() => {
    if (!scrollTargetId) return
    document.getElementById(`module-${scrollTargetId}`)?.scrollIntoView({ block: 'start' })
    setScrollTargetId(null)
  }, [scrollTargetId, isSearching])

  const showModule = (moduleId) => {
    setQuery('')
    setTypeFilter('all')
    expand(moduleId)
    setScrollTargetId(moduleId)
  }

  const listActions = { ...actions, onShowInModule: showModule }
  const visibleRecent = showAllRecent ? recentMaterials : recentMaterials.slice(0, RECENT_PREVIEW_COUNT)
  const newestFirstModules = useMemo(() => [...publishedModules].reverse(), [publishedModules])

  return (
    <div>
      <header className="mb-3 border-b border-line pb-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{course.code} · {course.title}</p>
        <h1 className="mt-0.5 text-2xl font-semibold text-ink">Modules</h1>
        <p className="mt-0.5 text-sm tabular-nums text-muted">
          Week {course.current_week} of {course.total_weeks} · {pluralise(publishedModules.length, 'module')} · {pluralise(materials.length, 'file')}
        </p>
      </header>

      {publishedModules.length > 0 && (
        <div className="sticky top-14 z-20 -mx-4 border-b border-line bg-surface px-4 py-2.5 sm:-mx-6 sm:px-6 lg:top-0">
          <MaterialToolbar query={query} onQueryChange={setQuery} typeFilter={typeFilter} onTypeFilterChange={setTypeFilter} typeCounts={typeCounts} placeholder="Search by file name, topic, or week (e.g. Week 14)" />
          {!isSearching && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {currentWeekModule && (
                <Button size="sm" variant="primary" icon={CalendarDays} onClick={() => showModule(currentWeekModule.id)}>
                  Go to week {course.current_week}
                </Button>
              )}
              {publishedModules.length > 3 && (
                <label className="flex items-center gap-1.5 text-xs text-muted">
                  <span className="sr-only">Jump to week</span>
                  <select
                    aria-label="Jump to week"
                    defaultValue=""
                    onChange={(event) => {
                      if (event.target.value) {
                        showModule(event.target.value)
                        event.target.value = ''
                      }
                    }}
                    className="min-h-11 rounded border border-line bg-white px-2.5 text-base font-medium text-ink focus:border-navy sm:min-h-8 sm:text-[13px]"
                  >
                    <option value="">Jump to week…</option>
                    {newestFirstModules.map((module) => (
                      <option key={module.id} value={module.id}>
                        Week {module.week_number}: {module.title}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="flex gap-2 sm:ml-auto">
                <Button size="sm" icon={ChevronsUpDown} onClick={() => expandAll(publishedModules.map((module) => module.id))}>
                  Expand all
                </Button>
                <Button size="sm" icon={ChevronsDownUp} onClick={collapseAll}>
                  Collapse all
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {actions.downloadError && (
        <div className="mt-3">
          <Banner variant="error" onDismiss={actions.clearDownloadError}>{actions.downloadError}</Banner>
        </div>
      )}

      <div className="mt-4 space-y-5">
        {publishedModules.length === 0 && (
          <EmptyState icon={Inbox} title="No modules are published yet">
            Your professor has not published any modules for this course. Check back after the first lecture.
          </EmptyState>
        )}

        {publishedModules.length > 0 && isSearching && (
          <section aria-label="Search results">
            <p role="status" className="mb-2 text-sm font-medium text-ink">
              {pluralise(searchResults.length, 'file')} found
              {query.trim() && <span className="text-muted"> for “{query.trim()}”</span>}
            </p>
            {searchResults.length ? (
              <MaterialList materials={searchResults} modulesById={modulesById} showModule label="Search results" actions={listActions} />
            ) : (
              <EmptyState
                icon={FileSearch}
                title="No files match your search"
                action={
                  <Button
                    onClick={() => {
                      setQuery('')
                      setTypeFilter('all')
                    }}
                  >
                    Clear search and filters
                  </Button>
                }
              >
                Try a shorter search, a topic name such as “joins”, or a different file type.
              </EmptyState>
            )}
          </section>
        )}

        {publishedModules.length > 0 && !isSearching && (
          <>
            {recentMaterials.length > 0 && (
              <section aria-labelledby="recent-heading">
                <h2 id="recent-heading" className="text-sm font-semibold text-ink">
                  Recently added
                </h2>
                <p className="mb-2 text-xs text-muted">Files added in the last 7 days</p>
                <MaterialList materials={visibleRecent} modulesById={modulesById} showModule label="Recently added files" actions={listActions} />
                {recentMaterials.length > RECENT_PREVIEW_COUNT && (
                  <div className="mt-2">
                    <Button size="sm" onClick={() => setShowAllRecent((current) => !current)}>
                      {showAllRecent ? 'Show fewer' : `Show all ${recentMaterials.length} recent files`}
                    </Button>
                  </div>
                )}
              </section>
            )}
            <section aria-label="All modules" className="space-y-2">
              {newestFirstModules.map((module) => (
                <StudentModuleCard
                  key={module.id}
                  module={module}
                  materials={materialsByModule.get(module.id) ?? []}
                  isExpanded={expandedIds.has(module.id)}
                  onToggle={() => toggle(module.id)}
                  isCurrentWeek={module.week_number === course.current_week}
                  actions={listActions}
                />
              ))}
            </section>
          </>
        )}
      </div>

      {actions.previewMaterial && <PreviewDialog material={actions.previewMaterial} onClose={actions.closePreview} onDownload={actions.downloadMaterial} />}
    </div>
  )
}
