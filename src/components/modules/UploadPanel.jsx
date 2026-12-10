import { useState } from 'react'
import { CheckCircle2, RotateCcw, Upload, X, XCircle } from 'lucide-react'
import Button from '../ui/Button'
import { ProgressBar } from '../ui/Feedback'
import { formatFileSize } from '../../lib/format'
import { MAX_FILE_SIZE_LABEL, SUPPORTED_FORMATS_TEXT } from '../../lib/fileTypes'

function UploadQueueItem({ item, onRetry, onRetryEmail, onDismiss }) {
  return (
    <li className={`rounded border bg-white p-3 ${item.status === 'failed' ? 'border-danger border-l-4' : item.status === 'uploading' ? 'border-navy-200 border-l-4 border-l-navy' : 'border-line'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-sm font-medium text-ink">{item.file.name}</p>
          <p className="text-xs tabular-nums text-muted">{formatFileSize(item.file.size)}</p>
        </div>
        {item.status === 'uploading' && (
          <span className="shrink-0 rounded-sm border border-navy-200 bg-navy-50 px-1.5 py-0.5 text-[11px] font-semibold text-navy">
            Uploading
          </span>
        )}
        {item.status === 'done' && (
          <span className="flex shrink-0 items-center gap-1 rounded-sm border border-success bg-success-bg px-1.5 py-0.5 text-xs font-semibold text-success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Uploaded
          </span>
        )}
      </div>

      {item.status === 'uploading' && (
        <div className="mt-2">
          <ProgressBar percent={item.progress} label={`Uploading ${item.file.name}`} />
          <p role="status" className="mt-1 text-xs text-muted">
            {typeof item.progress === 'number' ? `Uploading… ${item.progress}%` : 'Uploading… (progress cannot be measured)'}
          </p>
        </div>
      )}

      {item.status === 'failed' && (
        <div role="alert" className="mt-2 rounded border border-danger bg-danger-bg p-2.5">
          <p className="flex items-start gap-1.5 text-sm text-ink">
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            <span>
              <span className="font-semibold">Upload failed. </span>
              {item.errorMessage}
            </span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {item.isRetryable && (
              <Button size="sm" icon={RotateCcw} onClick={() => onRetry(item.id)} className="scroll-mt-24 scroll-mb-24">
                Retry upload
              </Button>
            )}
            <Button size="sm" icon={X} onClick={() => onDismiss(item.id)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {item.status === 'done' && item.emailStatus === 'sending' && (
        <p role="status" className="mt-2 text-xs text-muted">Emailing enrolled students…</p>
      )}
      {item.status === 'done' && item.emailStatus === 'sent' && (
        <p role="status" className="mt-2 text-xs text-success">{item.emailMessage}</p>
      )}
      {item.status === 'done' && item.emailStatus === 'none' && (
        <p role="status" className="mt-2 text-xs text-muted">{item.emailMessage}</p>
      )}
      {item.status === 'done' && item.emailStatus === 'failed' && (
        <div role="alert" className="mt-2 rounded border border-danger bg-danger-bg p-2.5">
          <p className="text-sm text-ink">
            <span className="font-semibold">Student email notification failed. </span>
            {item.emailError || item.emailMessage}
          </p>
          <Button size="sm" icon={RotateCcw} onClick={() => onRetryEmail(item.id)} className="mt-2 scroll-mt-24 scroll-mb-24">
            Retry email
          </Button>
        </div>
      )}
    </li>
  )
}

export default function UploadPanel({ moduleTitle, queueItems, onChooseFiles, onDropFiles, onRetry, onRetryEmail, onDismiss }) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setIsDraggingOver(true)
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setIsDraggingOver(false)
          if (event.dataTransfer.files.length) onDropFiles(event.dataTransfer.files)
        }}
        className={`flex flex-col items-start gap-2.5 rounded border border-dashed px-3.5 py-3 transition-colors sm:flex-row sm:items-center ${
          isDraggingOver ? 'border-navy bg-navy-50' : 'border-navy-200 bg-white hover:border-navy'
        }`}
      >
        <Button icon={Upload} onClick={onChooseFiles} aria-label={`Choose files to upload to ${moduleTitle}`}>
          Choose files
        </Button>
        <p className="text-xs leading-relaxed text-muted">
          or drop files here. {SUPPORTED_FORMATS_TEXT}, up to {MAX_FILE_SIZE_LABEL} each.
        </p>
      </div>
      {queueItems.length > 0 && (
        <ul aria-label="Uploads" className="space-y-2">
          {queueItems.map((item) => (
            <UploadQueueItem key={item.id} item={item} onRetry={onRetry} onRetryEmail={onRetryEmail} onDismiss={onDismiss} />
          ))}
        </ul>
      )}
    </div>
  )
}
