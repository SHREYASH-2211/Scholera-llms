const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(isoString) {
  return isoString ? dateFormatter.format(new Date(isoString)) : ''
}

export function formatDateTime(isoString) {
  return isoString ? dateTimeFormatter.format(new Date(isoString)) : ''
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function pluralise(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}

export const NEW_MATERIAL_WINDOW_DAYS = 7

export function isRecent(isoString, days = NEW_MATERIAL_WINDOW_DAYS) {
  if (!isoString) return false
  return Date.now() - new Date(isoString).getTime() <= days * 24 * 60 * 60 * 1000
}

export function describeError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback
  if (typeof error === 'string') return error
  return error.message || fallback
}

export function isMissingMultiCourseMigration(error) {
  if (error?.code !== '42703') return false
  return /\bcolumn\s+(?:public\.)?courses\.(?:owner_id|semester|academic_year|allow_discovery|archived_at)\s+does not exist\b/i.test(error.message ?? '')
}
