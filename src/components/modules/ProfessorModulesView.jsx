import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronsDownUp, ChevronsUpDown, FileSearch, FolderOpen, Plus } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useCourse } from '../../context/CourseContext'
import { useDemoMode } from '../../context/DemoModeContext'
import useExpandedModules from '../../hooks/useExpandedModules'
import useMaterialActions from '../../hooks/useMaterialActions'
import useUploadQueue from '../../hooks/useUploadQueue'
import { filterMaterials, groupByModule } from '../../lib/materialFilters'
import { describeError, formatDateTime, pluralise } from '../../lib/format'
import { createModule, deleteModule, publishModule, unpublishModule, updateModule } from '../../services/moduleService'
import { removeMaterial } from '../../services/materialService'
import { describeEmailDelivery, sendCourseEmailNotification } from '../../services/courseNotificationService'
import Banner, { EmptyState } from '../ui/Feedback'
import Button from '../ui/Button'
import { ConfirmDialog } from '../ui/Modal'
import MaterialToolbar from './MaterialToolbar'
import MaterialList from './MaterialList'
import PreviewDialog from './PreviewDialog'
import ProfessorModuleCard from './ProfessorModuleCard'
import ModuleFormDialog from './ModuleFormDialog'
import PublishModuleDialog from './PublishModuleDialog'

export default function ProfessorModulesView() {
  const { profile } = useAuth()
  const { course, modules, materials, accountCounts, reload } = useCourse()
  const { simulateUploadFailure, simulatePublishFailure } = useDemoMode()
  const actions = useMaterialActions()
  const [searchParams, setSearchParams] = useSearchParams()
  const { expandedIds, toggle, expand, expandAll, collapseAll } = useExpandedModules()

  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all') // all | published | draft
  const [notice, setNotice] = useState(null) // { variant, title, text }
  const [moduleForm, setModuleForm] = useState(null) // { module } | { module: null }
  const [publishTarget, setPublishTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [unpublishTarget, setUnpublishTarget] = useState(null)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [confirmState, setConfirmState] = useState({ isBusy: false, errorMessage: '' })
  const hasSetInitialExpansion = useRef(false)

  const modulesById = useMemo(() => new Map(modules.map((module) => [module.id, module])), [modules])
  const materialsByModule = useMemo(() => groupByModule(materials), [materials])
  const orderedModules = useMemo(() => [...modules].sort((a, b) => b.week_number - a.week_number), [modules])
  const publishedCount = modules.filter((module) => module.status === 'published').length
  const draftCount = modules.length - publishedCount
  const filteredModules = useMemo(() => {
    if (statusFilter === 'all') return orderedModules
    return orderedModules.filter((module) => module.status === statusFilter)
  }, [orderedModules, statusFilter])

  const isSearching = query.trim() !== '' || typeFilter !== 'all'
  const searchResults = useMemo(() => (isSearching ? filterMaterials(materials, modulesById, query, typeFilter) : []), [isSearching, materials, modulesById, query, typeFilter])
  const typeCounts = useMemo(() => {
    const counts = { all: materials.length }
    for (const material of materials) counts[material.file_type] = (counts[material.file_type] ?? 0) + 1
    return counts
  }, [materials])

  const refreshContent = useCallback(() => reload({ silent: true }), [reload])
  const notifyPdfUpload = useCallback(
    ({ materialId, moduleId }) => {
      if (modulesById.get(moduleId)?.status !== 'published') return null
      return sendCourseEmailNotification({ event: 'pdf_uploaded', materialId })
    },
    [modulesById],
  )
  const uploadQueue = useUploadQueue({
    courseId: course.id,
    userId: profile.id,
    simulateFailure: simulateUploadFailure,
    onUploaded: refreshContent,
    onPdfUploaded: notifyPdfUpload,
  })
  const actualStudentCount = accountCounts?.student_accounts ?? 0
  const studentCountLabel = `${pluralise(actualStudentCount, 'enrolled student')} with a Scholera email address`

  useEffect(() => {
    if (hasSetInitialExpansion.current || !modules.length) return
    hasSetInitialExpansion.current = true
    const linkedModuleId = searchParams.get('module')
    const initialModule = modules.find((module) => module.id === linkedModuleId) ?? modules.find((module) => module.week_number === course.current_week)
    if (initialModule) expand(initialModule.id)
    if (linkedModuleId) setSearchParams({}, { replace: true })
  }, [modules, course.current_week, searchParams, expand, setSearchParams])

  const closeConfirm = () => {
    setDeleteTarget(null)
    setUnpublishTarget(null)
    setRemoveTarget(null)
    setConfirmState({ isBusy: false, errorMessage: '' })
  }

  /** Runs a confirmed action; keeps the dialog open with an error message if it fails. */
  const runConfirmed = async (action) => {
    if (confirmState.isBusy) return
    setConfirmState({ isBusy: true, errorMessage: '' })
    try {
      await action()
      closeConfirm()
    } catch (error) {
      setConfirmState({ isBusy: false, errorMessage: describeError(error) })
    }
  }

  const orphanNotice = (count) => (count ? ` ${pluralise(count, 'stored file')} could not be removed from storage and may need manual cleanup. Students cannot access it.` : '')

  const handleSaveModule = async ({ title, description, weekNumber }) => {
    if (moduleForm.module) {
      await updateModule(moduleForm.module.id, { title, description, weekNumber })
      setNotice({ variant: 'success', title: 'Module saved', text: `Week ${weekNumber}: ${title.trim()} was updated.` })
    } else {
      const created = await createModule({ courseId: course.id, title, description, weekNumber })
      expand(created.id)
      setNotice({ variant: 'success', title: 'Module created', text: `Week ${weekNumber}: ${title.trim()} was created as a draft.` })
    }
    await refreshContent()
  }

  const handlePublishModule = async ({ announce, title, body }) => {
    if (simulatePublishFailure) {
      throw new Error('Simulated publishing failure (demonstration mode). Nothing was sent to Supabase.')
    }
    const result = await publishModule(publishTarget.id, { announce, announcementTitle: title, announcementBody: body })
    await refreshContent()
    const when = formatDateTime(result.module_published_at)
    const notification = {
      event: 'module_published',
      moduleId: result.module_id,
      ...(result.announcement_id ? { announcementId: result.announcement_id } : {}),
    }
    try {
      const delivery = await sendCourseEmailNotification(notification)
      const needsRetry = delivery.failedCount > 0 || delivery.sendingCount > 0
      setNotice({
        variant: needsRetry || delivery.sentCount === 0 ? 'warning' : 'success',
        title: needsRetry
          ? 'Module published; some emails need attention'
          : delivery.sentCount === 0
            ? 'Module published; no student emails sent'
            : 'Module published; emails submitted',
        text: `Week ${publishTarget.week_number}: ${publishTarget.title} was published on ${when}. ${describeEmailDelivery(delivery)}`,
        retryEvent: needsRetry ? notification : null,
      })
    } catch (error) {
      setNotice({
        variant: 'warning',
        title: 'Module published; email notification failed',
        text: `Week ${publishTarget.week_number}: ${publishTarget.title} is available in Scholera, but student emails were not confirmed. ${describeError(error)}`,
        retryEvent: notification,
      })
    }
  }

  const handleRetryEmail = async () => {
    if (!notice?.retryEvent || notice.isRetrying) return
    const retryEvent = notice.retryEvent
    setNotice({ ...notice, isRetrying: true })
    try {
      const delivery = await sendCourseEmailNotification(retryEvent)
      const needsRetry = delivery.failedCount > 0 || delivery.sendingCount > 0
      setNotice({
        variant: needsRetry || delivery.sentCount === 0 ? 'warning' : 'success',
        title: needsRetry
          ? 'Some student emails still need attention'
          : delivery.sentCount === 0
            ? 'No student emails were sent'
            : 'Student email submissions complete',
        text: describeEmailDelivery(delivery),
        retryEvent: needsRetry ? retryEvent : null,
      })
    } catch (error) {
      setNotice({
        variant: 'warning',
        title: 'Email retry failed',
        text: describeError(error),
        retryEvent,
      })
    }
  }

  const handleDeleteModule = () =>
    runConfirmed(async () => {
      const { orphanedPaths } = await deleteModule(deleteTarget.id)
      await refreshContent()
      setNotice({
        variant: orphanedPaths.length ? 'warning' : 'success',
        title: 'Module deleted',
        text: `Week ${deleteTarget.week_number}: ${deleteTarget.title} and its materials were deleted.${orphanNotice(orphanedPaths.length)}`,
      })
    })

  const handleUnpublishModule = () =>
    runConfirmed(async () => {
      await unpublishModule(unpublishTarget.id)
      await refreshContent()
      setNotice({ variant: 'info', title: 'Module unpublished', text: `Week ${unpublishTarget.week_number}: ${unpublishTarget.title} is now a draft and hidden from students.` })
    })

  const handleRemoveMaterial = () =>
    runConfirmed(async () => {
      const { orphanedPaths } = await removeMaterial(removeTarget)
      await refreshContent()
      setNotice({
        variant: orphanedPaths.length ? 'warning' : 'success',
        title: 'File removed',
        text: `${removeTarget.file_name} was removed.${orphanNotice(orphanedPaths.length)}`,
      })
    })

  const showModule = (moduleId) => {
    setQuery('')
    setTypeFilter('all')
    expand(moduleId)
    setTimeout(() => document.getElementById(`module-${moduleId}`)?.scrollIntoView({ block: 'start' }), 0)
  }

  const listActions = { ...actions, onRemove: setRemoveTarget, onShowInModule: showModule }
  const nextWeek = modules.length ? Math.max(...modules.map((module) => module.week_number)) + 1 : 1

  return (
    <div>
      <header className="mb-3 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">{course.code} · {course.title}</p>
          <h1 className="mt-0.5 text-2xl font-semibold text-ink">Modules</h1>
          <p className="mt-0.5 text-sm tabular-nums text-muted">
            Week {course.current_week} of {course.total_weeks} · {pluralise(modules.length, 'module')} · {pluralise(materials.length, 'material')}
            {modules.length > 0 && ` · ${publishedCount} published, ${draftCount} draft`}
          </p>
        </div>
        <Button variant="primary" icon={Plus} onClick={() => setModuleForm({ module: null })}>
          New module
        </Button>
      </header>

      {modules.length > 0 && (
        <div className="sticky top-14 z-20 -mx-4 border-b border-line bg-surface px-4 py-2.5 sm:-mx-6 sm:px-6 lg:top-0">
          <MaterialToolbar query={query} onQueryChange={setQuery} typeFilter={typeFilter} onTypeFilterChange={setTypeFilter} typeCounts={typeCounts} placeholder="Search all materials or modules" />
          {!isSearching && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Filter modules by status" className="flex gap-1.5">
                {[
                  { value: 'all', label: `All (${modules.length})` },
                  { value: 'draft', label: `Drafts (${draftCount})` },
                  { value: 'published', label: `Published (${publishedCount})` },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={statusFilter === option.value}
                    onClick={() => setStatusFilter(option.value)}
                    className={`min-h-11 rounded border px-2.5 text-sm font-medium tabular-nums sm:min-h-8 sm:text-[13px] ${
                      statusFilter === option.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy-200 hover:bg-navy-50'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {orderedModules.length > 3 && (
                <select
                  aria-label="Jump to week"
                  defaultValue=""
                  onChange={(event) => {
                    if (event.target.value) {
                      setStatusFilter('all')
                      showModule(event.target.value)
                      event.target.value = ''
                    }
                  }}
                  className="min-h-11 rounded border border-line bg-white px-2.5 text-base font-medium text-ink focus:border-navy sm:min-h-8 sm:text-[13px]"
                >
                  <option value="">Jump to week…</option>
                  {orderedModules.map((module) => (
                    <option key={module.id} value={module.id}>
                      Week {module.week_number}: {module.title} {module.status === 'draft' ? '(Draft)' : ''}
                    </option>
                  ))}
                </select>
              )}
              <div className="flex gap-2 sm:ml-auto">
                <Button size="sm" icon={ChevronsUpDown} onClick={() => expandAll(filteredModules.map((module) => module.id))}>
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

      <div className="mt-4 space-y-3">
        {notice && (
          <Banner
            variant={notice.variant}
            title={notice.title}
            onDismiss={() => setNotice(null)}
            action={notice.retryEvent && (
              <Button size="sm" onClick={handleRetryEmail} isLoading={notice.isRetrying}>
                Retry email
              </Button>
            )}
          >
            {notice.text}
          </Banner>
        )}
        {actions.downloadError && <Banner variant="error" onDismiss={actions.clearDownloadError}>{actions.downloadError}</Banner>}

        {modules.length === 0 && (
          <EmptyState
            icon={FolderOpen}
            title="This course has no modules yet"
            action={
              <Button variant="primary" icon={Plus} onClick={() => setModuleForm({ module: null })}>
                Create the first module
              </Button>
            }
          >
            Organise materials by week. New modules start as drafts, so students see nothing until you publish.
            {course.is_empty_demo && ' This is the empty demonstration course. Use the course selector to switch back to CS301.'}
          </EmptyState>
        )}

        {modules.length > 0 && isSearching && (
          <section aria-label="Search results">
            <p role="status" className="mb-2 text-sm font-medium text-ink">
              {pluralise(searchResults.length, 'material')} found
              {query.trim() && <span className="text-muted"> for “{query.trim()}”</span>}
            </p>
            {searchResults.length ? (
              <MaterialList materials={searchResults} modulesById={modulesById} showModule canManage label="Search results" actions={listActions} />
            ) : (
              <EmptyState
                icon={FileSearch}
                title="No materials match your search"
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
                Try a shorter search or a different file type. Draft modules are included in professor search.
              </EmptyState>
            )}
          </section>
        )}

        {modules.length > 0 && !isSearching && (
          <section aria-label="All modules" className="space-y-2">
            {filteredModules.length === 0 ? (
              <EmptyState
                title={statusFilter === 'draft' ? 'No draft modules' : 'No published modules yet'}
                action={<Button onClick={() => setStatusFilter('all')}>Show all modules</Button>}
              >
                {statusFilter === 'draft' ? 'All modules in this course are currently published.' : 'Publish a draft module so students can view its materials.'}
              </EmptyState>
            ) : (
              filteredModules.map((module) => (
                <ProfessorModuleCard
                  key={module.id}
                  module={module}
                  materials={materialsByModule.get(module.id) ?? []}
                  isExpanded={expandedIds.has(module.id)}
                  isCurrentWeek={module.week_number === course.current_week}
                  onToggle={() => toggle(module.id)}
                  onExpand={() => expand(module.id)}
                  uploadItems={uploadQueue.items.filter((item) => item.moduleId === module.id)}
                  onAddFiles={(moduleId, files) => {
                    expand(moduleId)
                    uploadQueue.addFiles(moduleId, files)
                  }}
                  onRetryUpload={uploadQueue.retry}
                  onRetryEmail={uploadQueue.retryNotification}
                  onDismissUpload={uploadQueue.dismiss}
                  onEdit={() => setModuleForm({ module })}
                  onDelete={() => setDeleteTarget(module)}
                  onPublish={() => setPublishTarget(module)}
                  onUnpublish={() => setUnpublishTarget(module)}
                  actions={listActions}
                />
              ))
            )}
          </section>
        )}
      </div>

      {moduleForm && <ModuleFormDialog module={moduleForm.module} defaultWeek={nextWeek} onClose={() => setModuleForm(null)} onSubmit={handleSaveModule} />}
      {publishTarget && (
        <PublishModuleDialog
          module={publishTarget}
          materialCount={(materialsByModule.get(publishTarget.id) ?? []).length}
          studentCountLabel={studentCountLabel}
          onClose={() => setPublishTarget(null)}
          onPublish={handlePublishModule}
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={closeConfirm}
        onConfirm={handleDeleteModule}
        title="Delete this module?"
        confirmLabel="Delete module"
        isDanger
        isBusy={confirmState.isBusy}
        errorMessage={confirmState.errorMessage}
        message={
          deleteTarget &&
          `Week ${deleteTarget.week_number}: ${deleteTarget.title} and its ${pluralise((materialsByModule.get(deleteTarget.id) ?? []).length, 'file')} will be permanently deleted from the course and from storage. This cannot be undone.`
        }
      />
      <ConfirmDialog
        isOpen={Boolean(unpublishTarget)}
        onClose={closeConfirm}
        onConfirm={handleUnpublishModule}
        title="Unpublish this module?"
        confirmLabel="Unpublish"
        isBusy={confirmState.isBusy}
        errorMessage={confirmState.errorMessage}
        message={unpublishTarget && `Students will no longer see Week ${unpublishTarget.week_number}: ${unpublishTarget.title} or download its files. Announcements that link to it will stay, but the link will not open for students.`}
      />
      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        onClose={closeConfirm}
        onConfirm={handleRemoveMaterial}
        title="Remove this file?"
        confirmLabel="Remove file"
        isDanger
        isBusy={confirmState.isBusy}
        errorMessage={confirmState.errorMessage}
        message={removeTarget && `${removeTarget.file_name} will be permanently deleted from storage. This cannot be undone.`}
      />

      {actions.previewMaterial && <PreviewDialog material={actions.previewMaterial} onClose={actions.closePreview} onDownload={actions.downloadMaterial} />}
    </div>
  )
}
