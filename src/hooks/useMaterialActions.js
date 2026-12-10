import { useCallback, useState } from 'react'
import { getDownloadUrl } from '../services/materialService'
import { describeError } from '../lib/format'

function startBrowserDownload(url, fileName) {
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** Downloads use a 60-second signed URL generated for the signed-in user; nothing is public. */
export default function useMaterialActions() {
  const [previewMaterial, setPreviewMaterial] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)
  const [downloadError, setDownloadError] = useState('')

  const downloadMaterial = useCallback(async (material) => {
    setDownloadingId(material.id)
    setDownloadError('')
    try {
      startBrowserDownload(await getDownloadUrl(material), material.file_name)
    } catch (error) {
      setDownloadError(`Could not download "${material.file_name}". ${describeError(error)}`)
    } finally {
      setDownloadingId(null)
    }
  }, [])

  return {
    previewMaterial,
    openPreview: setPreviewMaterial,
    closePreview: () => setPreviewMaterial(null),
    downloadMaterial,
    downloadingId,
    downloadError,
    clearDownloadError: () => setDownloadError(''),
  }
}
