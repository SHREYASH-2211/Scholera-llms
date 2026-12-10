import { supabase } from '../lib/supabaseClient'
import { pluralise } from '../lib/format'

export async function sendCourseEmailNotification(event) {
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const accessToken = data.session?.access_token
  if (!accessToken) throw new Error('Your session has expired. Sign in again before sending course emails.')

  const response = await fetch('/api/course-notifications', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(event),
  })
  const result = await response.json().catch(() => null)
  if (!response.ok) throw new Error(result?.error || `Email service returned HTTP ${response.status}.`)
  return result
}

export function describeEmailDelivery(result) {
  if (result.recipientCount === 0) return 'No enrolled students have an email address on their Scholera account.'
  if (result.failedCount > 0) {
    return `${pluralise(result.sentCount, 'email')} accepted by SMTP; ${pluralise(result.failedCount, 'email')} failed and can be retried.`
  }
  if (result.sendingCount > 0) {
    return `${pluralise(result.sentCount, 'email')} accepted by SMTP; ${pluralise(result.sendingCount, 'email')} still processing.`
  }
  return `Email accepted by SMTP for ${pluralise(result.sentCount, 'enrolled student')}.`
}
