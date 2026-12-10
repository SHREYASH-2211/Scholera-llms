import { ChevronRight } from 'lucide-react'
import MaterialList from './MaterialList'
import { NewBadge } from '../ui/Badges'
import { isRecent, pluralise } from '../../lib/format'

export default function StudentModuleCard({ module, materials, isExpanded, onToggle, isCurrentWeek, actions }) {
  const newCount = materials.filter((material) => isRecent(material.created_at)).length
  const panelId = `module-panel-${module.id}`

  return (
    <section
      id={`module-${module.id}`}
      aria-label={`Week ${module.week_number}: ${module.title}`}
      className={`scroll-mt-48 rounded border bg-white ${isCurrentWeek ? 'border-navy-200 border-l-4 border-l-navy' : 'border-line'}`}
    >
      <h2>
        <button type="button" onClick={onToggle} aria-expanded={isExpanded} aria-controls={panelId} className="flex min-h-14 w-full items-center gap-3 px-3.5 py-3 text-left hover:bg-surface">
          <ChevronRight className={`h-5 w-5 shrink-0 text-navy transition-transform ${isExpanded ? 'rotate-90' : ''}`} aria-hidden="true" />
          <span className={`hidden h-9 w-11 shrink-0 items-center justify-center rounded border text-xs font-bold tabular-nums sm:inline-flex ${isCurrentWeek ? 'border-navy bg-navy text-white' : 'border-line bg-surface text-ink'}`}>
            W{module.week_number}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
              <span>Week {module.week_number}</span>
              {isCurrentWeek && <span className="rounded-sm border border-navy bg-navy-50 px-1.5 py-0.5 text-[11px] font-bold normal-case text-navy">Current week</span>}
            </span>
            <span className="mt-0.5 block text-base font-semibold leading-snug text-ink">{module.title}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end gap-1 text-xs tabular-nums text-muted">
            <span className="font-medium text-ink">{pluralise(materials.length, 'file')}</span>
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
        <div id={panelId} className="border-t border-line bg-surface">
          {module.description && <p className="border-b border-line bg-white px-4 py-2.5 text-sm leading-relaxed text-muted">{module.description}</p>}
          <div className="p-3">
            {materials.length ? (
              <MaterialList materials={materials} label={`Files in week ${module.week_number}`} actions={actions} />
            ) : (
              <p className="rounded border border-dashed border-line bg-white px-3 py-4 text-sm text-muted">No files have been added to this module yet.</p>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
