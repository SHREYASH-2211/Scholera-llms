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
    <li className="flex flex-col gap-2 border-b border-line px-3 py-3 last:border-b-0 sm:flex-row sm:items-center sm:gap-3">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <FileTypeIcon fileType={material.file_type} className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="min-w-0">
          <p className="break-words text-sm font-medium leading-snug text-ink">{material.file_name}</p>
          {showModule && parentModule && (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-navy">
              <span className="font-medium">
                Week {parentModule.week_number} · {parentModule.title}
              </span>
              {canManage && parentModule.status === 'draft' && <StatusBadge status="draft" />}
              {onShowInModule && (
                <button type="button" onClick={() => onShowInModule(parentModule.id)} className="min-h-6 rounded underline">
                  Go to module
                </button>
              )}
            </p>
          )}
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            <span>{FILE_TYPE_LABELS[material.file_type]}</span>
            <span aria-hidden="true">·</span>
            <span>{formatFileSize(material.size_bytes)}</span>
            <span aria-hidden="true">·</span>
            <span>Uploaded {formatDate(material.created_at)}</span>
            {isNew && <NewBadge />}
            {material.is_demo && <DemoBadge />}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pl-8 sm:pl-0">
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
