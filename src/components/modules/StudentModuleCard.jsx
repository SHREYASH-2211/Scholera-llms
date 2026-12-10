import { ChevronRight } from 'lucide-react'
import MaterialList from './MaterialList'
import { NewBadge } from '../ui/Badges'
import { isRecent, pluralise } from '../../lib/format'

export default function StudentModuleCard({ module, materials, isExpanded, onToggle, isCurrentWeek, actions }) {
  const newCount = materials.filter((material) => isRecent(material.created_at)).length
  const panelId = `module-panel-${module.id}`

  return (
    <section id={`module-${module.id}`} aria-label={`Week ${module.week_number}: ${module.title}`} className="scroll-mt-44 rounded border border-line bg-white">
      <h2>
        <button type="button" onClick={onToggle} aria-expanded={isExpanded} aria-controls={panelId} className="flex min-h-14 w-full items-center gap-3 px-3 py-3 text-left hover:bg-surface">
          <ChevronRight className={`h-5 w-5 shrink-0 text-navy ${isExpanded ? 'rotate-90' : ''}`} aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Week {module.week_number}
              {isCurrentWeek && <span className="rounded-sm border border-navy px-1.5 py-0.5 text-[11px] font-bold text-navy">Current week</span>}
            </span>
            <span className="block text-base font-semibold leading-snug text-ink">{module.title}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted">
            <span>{pluralise(materials.length, 'file')}</span>
            {newCount > 0 && (
              <span className="flex items-center gap-1">
                <NewBadge />
                <span>{newCount}</span>
              </span>
            )}
          </span>
        </button>
      </h2>
      {isExpanded && (
        <div id={panelId} className="border-t border-line">
          {module.description && <p className="px-3 pt-3 text-sm leading-relaxed text-muted">{module.description}</p>}
          <div className="p-3">
            {materials.length ? (
              <MaterialList materials={materials} label={`Files in week ${module.week_number}`} actions={actions} />
            ) : (
              <p className="rounded border border-dashed border-line px-3 py-4 text-sm text-muted">No files have been added to this module yet.</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
