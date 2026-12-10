export const STORAGE_BUCKET = 'course-materials'
export const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024
export const MAX_FILE_SIZE_LABEL = '20 MB'

export const FILE_TYPE_FILTERS = [
  { value: 'all', label: 'All types' },
  { value: 'pdf', label: 'PDF' },
  { value: 'pptx', label: 'Slides' },
  { value: 'docx', label: 'Documents' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Video' },
]

export const FILE_TYPE_LABELS = {
  pdf: 'PDF',
  pptx: 'PPTX',
  docx: 'DOCX',
  image: 'Image',
  video: 'Video',
}

const EXTENSION_TO_TYPE = {
  pdf: 'pdf',
  pptx: 'pptx',
  docx: 'docx',
  png: 'image',
  jpg: 'image',
  jpeg: 'image',
  gif: 'image',
  webp: 'image',
  mp4: 'video',
  webm: 'video',
  mov: 'video',
}

export const ACCEPT_ATTRIBUTE = '.pdf,.pptx,.docx,.png,.jpg,.jpeg,.gif,.webp,.mp4,.webm,.mov'
export const SUPPORTED_FORMATS_TEXT = 'PDF, PPTX, DOCX, images (PNG, JPG, GIF, WebP) and video (MP4, WebM, MOV)'

const MIME_BY_EXTENSION = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
}

export function getExtension(fileName) {
  const dotIndex = fileName.lastIndexOf('.')
  return dotIndex === -1 ? '' : fileName.slice(dotIndex + 1).toLowerCase()
}

/** Returns one of pdf | pptx | docx | image | video, or null when unsupported. */
export function classifyFileName(fileName) {
  return EXTENSION_TO_TYPE[getExtension(fileName)] ?? null
}

export function mimeTypeForFile(file) {
  return MIME_BY_EXTENSION[getExtension(file.name)] || file.type || 'application/octet-stream'
}

export function canPreview(fileType) {
  return fileType === 'pdf' || fileType === 'image' || fileType === 'video'
}

/** Storage-safe object name. The original name is kept in the database for display. */
export function toStorageFileName(fileName) {
  return fileName
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^A-Za-z0-9._-]/g, '_')
}
