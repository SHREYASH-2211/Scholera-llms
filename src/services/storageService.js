import { supabase, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../lib/supabaseClient'
import { STORAGE_BUCKET } from '../lib/fileTypes'

const encodePath = (objectPath) => objectPath.split('/').map(encodeURIComponent).join('/')

export async function uploadObjectWithProgress({ objectPath, file, contentType, onProgress }) {
  const { data } = await supabase.auth.getSession()
  const accessToken = data.session?.access_token
  if (!accessToken) throw new Error('Your session has expired. Please sign in again.')

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/${encodePath(objectPath)}`)
    request.setRequestHeader('Authorization', `Bearer ${accessToken}`)
    request.setRequestHeader('apikey', SUPABASE_PUBLISHABLE_KEY)
    request.setRequestHeader('x-upsert', 'false')
    request.setRequestHeader('cache-control', 'max-age=3600')
    request.setRequestHeader('Content-Type', contentType)

    request.upload.onprogress = (event) => {
      onProgress?.(event.lengthComputable ? Math.round((event.loaded / event.total) * 100) : null)
    }
    request.onload = () => {
      if (request.status >= 200 && request.status < 300) {
        resolve()
        return
      }
      let message = `Upload failed (HTTP ${request.status}).`
      try {
        const body = JSON.parse(request.responseText)
        message = body.message || body.error || message
      } catch {

      }
      if (request.status === 403 || /row-level security/i.test(message)) {
        message = 'You are not allowed to upload files to this course.'
      } else if (request.status === 413) {
        message = 'The file is larger than the 20 MB limit.'
      }
      reject(new Error(message))
    }
    request.onerror = () => reject(new Error('Network error. Check your connection and retry.'))
    request.onabort = () => reject(new Error('The upload was cancelled.'))
    request.ontimeout = () => reject(new Error('The upload timed out. Retry when your connection is stable.'))
    request.send(file)
  })
}

export async function removeStorageObjects(objectPaths) {
  if (!objectPaths.length) return []
  const { data, error } = await supabase.storage.from(STORAGE_BUCKET).remove(objectPaths)
  if (error) return objectPaths
  const removed = new Set((data ?? []).map((entry) => entry.name))
  return objectPaths.filter((objectPath) => !removed.has(objectPath))
}

export async function createSignedUrl(objectPath, { downloadAs, expiresInSeconds = 60 } = {}) {
  const options = downloadAs ? { download: downloadAs } : undefined
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(objectPath, expiresInSeconds, options)
  if (error) throw error
  return data.signedUrl
}
