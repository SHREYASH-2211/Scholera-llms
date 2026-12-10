import { Download, Eye, Trash2 } from 'lucide-react'
import Button from '../ui/Button'
import FileTypeIcon from '../ui/FileTypeIcon'
import { DemoBadge, NewBadge, StatusBadge } from '../ui/Badges'
import { canPreview } from '../../lib/fileTypes'
import { FILE_TYPE_LABELS } from '../../lib/fileTypes'
import { formatDate, formatFileSize, isRecent } from '../../lib/format'

export default function MaterialRow({ material, parentModule, showModule = false, canManage = false, isDownloading = false, onPreview, onDownload, onRemove, onShowInModule }) {
  const isNew = isRecent(material.created_at)

  return (
    <li className="flex flex-col gap-2.5 border-b border-line px-3.5 py-3 transition-colors last:border-b-0 hover:bg-surface sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <FileTypeIcon fileType={material.file_type} framed className="h-4 w-4" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="break-words text-sm font-medium leading-snug text-ink">{material.file_name}</p>
            {isNew && <NewBadge />}
            {material.is_demo && <DemoBadge />}
          </div>
          {showModule && parentModule && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-navy">
              <span className="rounded-sm border border-navy-200 bg-navy-50 px-1.5 py-0.5 font-medium">
                Week {parentModule.week_number} · {parentModule.title}
              </span>
              {canManage && parentModule.status === 'draft' && <StatusBadge status="draft" />}
              {onShowInModule && (
                <button type="button" onClick={() => onShowInModule(parentModule.id)} className="min-h-6 rounded font-medium underline hover:text-navy-dark">
                  Go to module
                </button>
              )}
            </p>
          )}
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums text-muted">
            <span className="font-medium text-ink">{FILE_TYPE_LABELS[material.file_type]}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFileSize(material.size_bytes)}</span>
            <span aria-hidden="true">·</span>
            <span>Uploaded {formatDate(material.created_at)}</span>
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-11 sm:shrink-0 sm:pl-0">
        {canPreview(material.file_type) && (
          <Button size="sm" icon={Eye} onClick={() => onPreview(material)} aria-label={`Preview ${material.file_name}`}>
            Preview
          </Button>
        )}
        <Button size="sm" icon={Download} isLoading={isDownloading} onClick={() => onDownload(material)} aria-label={`Download ${material.file_name}`}>
          Download
        </Button>
        {canManage && (
          <Button size="sm" variant="danger" icon={Trash2} onClick={() => onRemove(material)} aria-label={`Remove ${material.file_name}`}>
            Remove
          </Button>
        )}
      </div>
    </li>
  )
}
