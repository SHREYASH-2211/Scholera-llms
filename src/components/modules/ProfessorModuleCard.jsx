import { useRef, useState } from 'react'
import { ChevronRight, Ellipsis, EyeOff, Pencil, Send, Trash2, Upload } from 'lucide-react'
import Button from '../ui/Button'
import Banner from '../ui/Feedback'
import { StatusBadge } from '../ui/Badges'
import MaterialList from './MaterialList'
import UploadPanel from './UploadPanel'
import { ACCEPT_ATTRIBUTE } from '../../lib/fileTypes'
import { pluralise } from '../../lib/format'

export default function ProfessorModuleCard({ module, materials, isExpanded, isCurrentWeek, onToggle, onExpand, uploadItems, onAddFiles, onRetryUpload, onRetryEmail, onDismissUpload, onEdit, onDelete, onPublish, onUnpublish, actions }) {
  const fileInputRef = useRef(null)
  const actionTriggerRef = useRef(null)
  const [isActionsOpen, setIsActionsOpen] = useState(false)
  const isDraft = module.status === 'draft'
  const panelId = `module-panel-${module.id}`

  const openFilePicker = () => {
    onExpand()
    fileInputRef.current?.click()
  }

  const handleFilesChosen = (event) => {
    const chosenFiles = event.target.files
    if (chosenFiles?.length) onAddFiles(module.id, chosenFiles)
    event.target.value = '' // lets the same file be chosen again after a failure
  }

  const handleDroppedFiles = (droppedFiles) => onAddFiles(module.id, droppedFiles)

  return (
    <section id={`module-${module.id}`} aria-label={`Week ${module.week_number}: ${module.title}`} className={`scroll-mt-44 rounded border border-l-4 border-line bg-white ${isDraft ? 'border-l-warning' : 'border-l-navy'}`}>
      <h2>
        <button type="button" onClick={onToggle} aria-expanded={isExpanded} aria-controls={panelId} className="flex min-h-14 w-full items-start gap-3 px-3 pb-1 pt-3 text-left hover:bg-surface">
          <ChevronRight className={`mt-1 h-5 w-5 shrink-0 text-navy ${isExpanded ? 'rotate-90' : ''}`} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Week {module.week_number}
              <StatusBadge status={module.status} />
              {isCurrentWeek && <span className="rounded-sm border border-navy px-1.5 py-0.5 text-[11px] font-bold normal-case text-navy">Current week</span>}
            </span>
            <span className="mt-0.5 block text-base font-semibold leading-snug text-ink">{module.title}</span>
            <span className="block text-xs font-normal text-muted">
              {pluralise(materials.length, 'material')}
              {isDraft ? ' · Hidden from students' : ' · Visible to students'}
            </span>
          </span>
        </button>
      </h2>

      <div className="flex flex-wrap gap-2 px-3 pb-3 pl-11">
        <input ref={fileInputRef} type="file" multiple accept={ACCEPT_ATTRIBUTE} onChange={handleFilesChosen} className="sr-only" tabIndex={-1} aria-hidden="true" />
        <Button size="sm" icon={Upload} onClick={openFilePicker}>
          Upload files
        </Button>
        {isDraft ? (
          <Button size="sm" variant="primary" icon={Send} onClick={onPublish} className="scroll-mt-24 scroll-mb-24">
            Publish
          </Button>
        ) : (
          <span className="self-center text-xs font-medium text-success">Published to students</span>
        )}
        <div className="relative">
          <Button
            ref={actionTriggerRef}
            size="sm"
            icon={Ellipsis}
            aria-label={`More actions for week ${module.week_number}`}
            aria-expanded={isActionsOpen}
            aria-haspopup="true"
            onClick={() => setIsActionsOpen((open) => !open)}
          >
            <span className="sr-only">More actions</span>
          </Button>
          {isActionsOpen && (
            <div
              className="absolute right-0 top-full z-20 mt-1 flex min-w-40 flex-col border border-line bg-white p-1 shadow-sm"
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setIsActionsOpen(false)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setIsActionsOpen(false)
                  actionTriggerRef.current?.focus()
                }
              }}
            >
              <button type="button" onClick={() => { setIsActionsOpen(false); onEdit() }} className="flex min-h-10 items-center gap-2 px-2 text-left text-sm text-ink hover:bg-surface focus-visible:bg-surface">
                <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
              </button>
              {!isDraft && (
                <button type="button" onClick={() => { setIsActionsOpen(false); onUnpublish() }} className="flex min-h-10 items-center gap-2 px-2 text-left text-sm text-ink hover:bg-surface focus-visible:bg-surface">
                  <EyeOff className="h-4 w-4" aria-hidden="true" /> Unpublish
                </button>
              )}
              <button type="button" onClick={() => { setIsActionsOpen(false); onDelete() }} className="flex min-h-10 items-center gap-2 px-2 text-left text-sm text-danger hover:bg-danger-bg focus-visible:bg-danger-bg">
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      {isExpanded && (
        <div id={panelId} className="space-y-3 border-t border-line p-3">
          {module.description && <p className="text-sm leading-relaxed text-muted">{module.description}</p>}
          {isDraft && <Banner variant="warning" title="Draft module">Students cannot see this module or its files until you publish it.</Banner>}
          <UploadPanel moduleTitle={module.title} queueItems={uploadItems} onChooseFiles={() => fileInputRef.current?.click()} onDropFiles={handleDroppedFiles} onRetry={onRetryUpload} onRetryEmail={onRetryEmail} onDismiss={onDismissUpload} />
          {materials.length ? (
            <MaterialList materials={materials} canManage label={`Materials in week ${module.week_number}`} actions={actions} />
          ) : (
            <p className="rounded border border-dashed border-line px-3 py-4 text-sm text-muted">No materials yet. Use “Choose files” above to upload the first one.</p>
          )}
        </div>
      )}
    </section>
  )
}
