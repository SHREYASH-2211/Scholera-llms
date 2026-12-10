import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/fetchAllPages'
import { classifyFileName, mimeTypeForFile, toStorageFileName, MAX_FILE_SIZE_BYTES, MAX_FILE_SIZE_LABEL, SUPPORTED_FORMATS_TEXT } from '../lib/fileTypes'
import { createSignedUrl, removeStorageObjects, uploadObjectWithProgress } from './storageService'

const MATERIAL_COLUMNS = 'id, course_id, module_id, file_name, file_type, mime_type, size_bytes, storage_path, is_demo, uploaded_by, created_at'

export async function fetchMaterials(courseId) {
  return fetchAllPages((start, end) =>
    supabase
      .from('materials')
      .select(MATERIAL_COLUMNS, { count: 'exact' })
      .eq('course_id', courseId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true })
      .range(start, end),
  )
}

/** Returns an error message when the file cannot be uploaded, otherwise null. */
export function validateFileForUpload(file) {
  if (!classifyFileName(file.name)) {
    return `"${file.name}" is not a supported format. Use ${SUPPORTED_FORMATS_TEXT}.`
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `"${file.name}" is larger than the ${MAX_FILE_SIZE_LABEL} limit.`
  }
  if (file.size === 0) return `"${file.name}" is empty.`
  return null
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

/**
 * Upload order keeps storage and database consistent:
 *  1. upload the object, 2. insert the metadata row,
 *  3. if the insert fails, remove the object again (and report it if that also fails).
 * With simulateFailure the network is never touched, so real data cannot be corrupted.
 */
export async function uploadMaterial({ courseId, moduleId, file, userId, onProgress, simulateFailure = false }) {
  const invalid = validateFileForUpload(file)
  if (invalid) throw new Error(invalid)

  if (simulateFailure) {
    for (const percent of [10, 30, 55]) {
      onProgress?.(percent)
      await wait(350)
    }
    throw new Error('Simulated upload failure (demonstration mode). No file was sent to Supabase.')
  }

  const materialId = crypto.randomUUID()
  const objectPath = `${courseId}/${moduleId}/${materialId}/${toStorageFileName(file.name)}`

  await uploadObjectWithProgress({ objectPath, file, contentType: mimeTypeForFile(file), onProgress })

  const { data, error } = await supabase
    .from('materials')
    .insert({
      id: materialId,
      course_id: courseId,
      module_id: moduleId,
      file_name: file.name,
      file_type: classifyFileName(file.name),
      mime_type: mimeTypeForFile(file),
      size_bytes: file.size,
      storage_path: objectPath,
      uploaded_by: userId,
    })
    .select('id')
    .single()

  if (error) {
    const stillThere = await removeStorageObjects([objectPath])
    const cleanupNote = stillThere.length
      ? ' The uploaded file could not be cleaned up automatically and may need manual removal.'
      : ''
    throw new Error(`The file uploaded but its details could not be saved (${error.message}).${cleanupNote}`)
  }
  return data
}

/**
 * Deletes the database row first, then the stored object. If the second step fails
 * the row is already gone, so students never see a broken link; the orphan is reported.
 */
export async function removeMaterial(material) {
  const { error } = await supabase.from('materials').delete().eq('id', material.id)
  if (error) throw error
  const failedPaths = await removeStorageObjects([material.storage_path])
  return { orphanedPaths: failedPaths }
}

export async function getDownloadUrl(material) {
  return createSignedUrl(material.storage_path, { downloadAs: material.file_name, expiresInSeconds: 60 })
}

export async function getPreviewUrl(material) {
  return createSignedUrl(material.storage_path, { expiresInSeconds: 300 })
}
