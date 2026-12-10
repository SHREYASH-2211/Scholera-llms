import { useCallback, useEffect, useState } from 'react'
import { Download, ExternalLink } from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Banner, { Spinner } from '../ui/Feedback'
import { getPreviewUrl } from '../../services/materialService'
import { describeError, formatFileSize } from '../../lib/format'

export default function PreviewDialog({ material, onClose, onDownload }) {
  const [url, setUrl] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  const loadUrl = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage('')
    try {
      setUrl(await getPreviewUrl(material))
    } catch (error) {
      setErrorMessage(describeError(error, 'The preview could not be loaded.'))
    } finally {
      setIsLoading(false)
    }
  }, [material])

  useEffect(() => {
    loadUrl()
  }, [loadUrl])

  return (
    <Modal
      isOpen
      onClose={onClose}
      size="lg"
      title={material.file_name}
      footer={
        <>
          {url && (
            <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 rounded border border-line bg-white px-3.5 text-sm font-medium text-navy hover:bg-navy-50 sm:min-h-9">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open in new tab
            </a>
          )}
          <Button icon={Download} onClick={() => onDownload(material)}>
            Download
          </Button>
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <p className="mb-3 text-xs text-muted">{formatFileSize(material.size_bytes)}. The preview link expires after a few minutes.</p>
      {isLoading && <Spinner label="Loading preview…" />}
      {errorMessage && (
        <Banner variant="error" title="Preview unavailable" action={<Button size="sm" onClick={loadUrl}>Retry</Button>}>
          {errorMessage}
        </Banner>
      )}
      {url && material.file_type === 'image' && <img src={url} alt={material.file_name} className="mx-auto max-h-[60vh] max-w-full border border-line" />}
      {url && material.file_type === 'video' && (
        <video src={url} controls preload="metadata" className="mx-auto max-h-[60vh] w-full border border-line bg-ink">
          Your browser cannot play this video. Use Download instead.
        </video>
      )}
      {url && material.file_type === 'pdf' && (
        <>
          <iframe src={url} title={`Preview of ${material.file_name}`} className="h-[60vh] w-full border border-line" />
          <p className="mt-2 text-xs text-muted">If the PDF does not appear on your phone, use Open in new tab or Download.</p>
        </>
      )}
    </Modal>
  )
}
