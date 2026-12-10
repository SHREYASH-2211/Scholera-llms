import { useCallback, useRef, useState } from 'react'
import { uploadMaterial, validateFileForUpload } from '../services/materialService'
import { describeError } from '../lib/format'

/**
 * Tracks uploads per module. Each item is: uploading (with real or indeterminate progress),
 * done, or failed (retryable unless the file itself was invalid).
 */
export default function useUploadQueue({ courseId, userId, simulateFailure, onUploaded, onPdfUploaded }) {
  const [items, setItems] = useState([])
  const inFlightIds = useRef(new Set())
  const notificationInFlightIds = useRef(new Set())

  const patchItem = useCallback((itemId, changes) => {
    setItems((current) => current.map((item) => (item.id === itemId ? { ...item, ...changes } : item)))
  }, [])

  const notifyPdfUpload = useCallback(
    async (item, materialId) => {
      if (!item.file.name.toLowerCase().endsWith('.pdf') || !onPdfUploaded) return null
      patchItem(item.id, { emailStatus: 'sending', emailMessage: '', emailError: '' })
      try {
        const result = await onPdfUploaded({ materialId, moduleId: item.moduleId })
        if (!result) {
          patchItem(item.id, { emailStatus: 'not-applicable' })
          return null
        }
        const emailStatus = result.failedCount > 0 || result.sendingCount > 0
          ? 'failed'
          : result.sentCount === 0
            ? 'none'
            : 'sent'
        patchItem(item.id, { emailStatus, emailResult: result, emailMessage: result.message })
        return { retryNeeded: emailStatus === 'failed' }
      } catch (error) {
        patchItem(item.id, { emailStatus: 'failed', emailError: describeError(error) })
        return { retryNeeded: true }
      }
    },
    [onPdfUploaded, patchItem],
  )

  const runUpload = useCallback(
    async (item) => {
      if (inFlightIds.current.has(item.id)) return // prevents duplicate submissions
      inFlightIds.current.add(item.id)
      patchItem(item.id, { status: 'uploading', progress: 0, errorMessage: '' })
      try {
        const material = await uploadMaterial({
          courseId,
          moduleId: item.moduleId,
          file: item.file,
          userId,
          simulateFailure,
          onProgress: (percent) => patchItem(item.id, { progress: percent }),
        })
        patchItem(item.id, { status: 'done', progress: 100, materialId: material.id })
        await onUploaded()
        const notification = await notifyPdfUpload(item, material.id)
        if (!notification?.retryNeeded) {
          setTimeout(() => setItems((current) => current.filter((candidate) => candidate.id !== item.id)), 5000)
        }
      } catch (error) {
        patchItem(item.id, { status: 'failed', progress: null, errorMessage: describeError(error), isRetryable: true })
      } finally {
        inFlightIds.current.delete(item.id)
      }
    },
    [courseId, userId, simulateFailure, onUploaded, notifyPdfUpload, patchItem],
  )

  const addFiles = useCallback(
    (moduleId, fileList) => {
      const newItems = []
      for (const file of Array.from(fileList)) {
        const validationMessage = validateFileForUpload(file)
        const isAlreadyQueued = items.some(
          (item) => item.moduleId === moduleId && item.file.name === file.name && item.file.size === file.size && item.status !== 'failed',
        )
        if (isAlreadyQueued) continue
        newItems.push({
          id: crypto.randomUUID(),
          moduleId,
          file,
          status: validationMessage ? 'failed' : 'uploading',
          progress: validationMessage ? null : 0,
          errorMessage: validationMessage ?? '',
          isRetryable: !validationMessage,
        })
      }
      if (!newItems.length) return
      setItems((current) => [...current, ...newItems])
      newItems.filter((item) => item.status === 'uploading').forEach(runUpload)
    },
    [items, runUpload],
  )

  const retry = useCallback(
    (itemId) => {
      const item = items.find((candidate) => candidate.id === itemId)
      if (item && item.isRetryable) runUpload(item)
    },
    [items, runUpload],
  )

  const retryNotification = useCallback(
    async (itemId) => {
      const item = items.find((candidate) => candidate.id === itemId)
      if (!item?.materialId || notificationInFlightIds.current.has(itemId)) return
      notificationInFlightIds.current.add(itemId)
      try {
        const result = await notifyPdfUpload(item, item.materialId)
        if (!result?.retryNeeded) {
          setTimeout(() => setItems((current) => current.filter((candidate) => candidate.id !== itemId)), 5000)
        }
      } finally {
        notificationInFlightIds.current.delete(itemId)
      }
    },
    [items, notifyPdfUpload],
  )

  const dismiss = useCallback((itemId) => setItems((current) => current.filter((item) => item.id !== itemId)), [])

  return { items, addFiles, retry, retryNotification, dismiss }
}
