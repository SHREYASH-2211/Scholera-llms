import { createHash } from 'node:crypto'
import nodemailer from 'nodemailer'
import { createClient } from '@supabase/supabase-js'
import { buildCourseEmail } from './emailTemplates.js'

const EMAIL_DELIVERIES_TABLE = 'email_notification_deliveries'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

class InvalidNotificationRequestError extends Error {}
class NotificationConflictError extends Error {}

function respond(res, status, payload) {
  return res.status(status).json(payload)
}

function getSmtpConfig(env) {
  const port = Number(env.SMTP_PORT || 587)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be a valid TCP port.')
  }
  const required = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM']
  const missing = required.filter((key) => !env[key]?.trim())
  if (missing.length) {
    throw new Error(`Configure the server-side SMTP settings: ${missing.join(', ')}.`)
  }
  return {
    host: env.SMTP_HOST,
    port,
    secure: env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    pool: true,
    maxConnections: 5,
    maxMessages: 50,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  }
}

async function loadNotificationTarget(admin, event, body) {
  if (event === 'module_published') {
    if (!UUID_PATTERN.test(body.moduleId ?? '')) throw new InvalidNotificationRequestError('A valid moduleId is required.')
    const { data: module, error } = await admin
      .from('modules')
      .select('id, course_id, week_number, title, description, status, published_at, created_by')
      .eq('id', body.moduleId)
      .maybeSingle()
    if (error) throw error
    if (!module || module.status !== 'published') throw new NotificationConflictError('Only published modules can trigger email.')

    let announcement = null
    if (body.announcementId) {
      if (!UUID_PATTERN.test(body.announcementId)) throw new InvalidNotificationRequestError('A valid announcementId is required.')
      const { data, error: announcementError } = await admin
        .from('announcements')
        .select('id, course_id, module_id, title, body, status')
        .eq('id', body.announcementId)
        .eq('course_id', module.course_id)
        .maybeSingle()
      if (announcementError) throw announcementError
      if (!data || data.status !== 'published' || data.module_id !== module.id) {
        throw new NotificationConflictError('The linked announcement is not published for this module.')
      }
      announcement = data
    }

    return {
      courseId: module.course_id,
      authorId: module.created_by,
      eventKey: `module:${module.id}:${module.published_at}`,
      content: { event, module, announcement },
    }
  }

  if (event === 'pdf_uploaded') {
    if (!UUID_PATTERN.test(body.materialId ?? '')) throw new InvalidNotificationRequestError('A valid materialId is required.')
    const { data: material, error } = await admin
      .from('materials')
      .select('id, course_id, module_id, file_name, file_type, uploaded_by')
      .eq('id', body.materialId)
      .maybeSingle()
    if (error) throw error
    if (!material || material.file_type !== 'pdf') throw new NotificationConflictError('Only uploaded PDF materials can trigger this email.')

    const { data: module, error: moduleError } = await admin
      .from('modules')
      .select('id, course_id, week_number, title, status')
      .eq('id', material.module_id)
      .maybeSingle()
    if (moduleError) throw moduleError
    if (!module || module.status !== 'published' || module.course_id !== material.course_id) {
      throw new NotificationConflictError('PDF upload notifications are sent only for published modules.')
    }

    return {
      courseId: material.course_id,
      authorId: material.uploaded_by,
      eventKey: `pdf:${material.id}`,
      content: { event, module, material },
    }
  }

  if (event === 'announcement_published') {
    if (!UUID_PATTERN.test(body.announcementId ?? '')) throw new InvalidNotificationRequestError('A valid announcementId is required.')
    const { data: announcement, error } = await admin
      .from('announcements')
      .select('id, course_id, title, body, status, published_at, created_by')
      .eq('id', body.announcementId)
      .maybeSingle()
    if (error) throw error
    if (!announcement || announcement.status !== 'published') throw new NotificationConflictError('Only published announcements can trigger email.')
    return {
      courseId: announcement.course_id,
      authorId: announcement.created_by,
      eventKey: `announcement:${announcement.id}:${announcement.published_at}`,
      content: { event, announcement },
    }
  }

  throw new InvalidNotificationRequestError('Unsupported notification event.')
}

function deliveryMessageId(eventKey, recipientId) {
  const digest = createHash('sha256').update(`${eventKey}:${recipientId}`).digest('hex')
  return `<${digest}@scholera>`
}

export async function handleCourseNotifications(req, res, env = process.env) {
  if (req.method !== 'POST') return respond(res, 405, { error: 'Method not allowed.' })
  const missingServerConfig = ['VITE_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']
    .filter((key) => !env[key]?.trim())
  if (missingServerConfig.length) {
    return respond(res, 503, { error: `Configure server-side Supabase settings: ${missingServerConfig.join(', ')}.` })
  }

  const authorization = req.headers?.authorization ?? req.headers?.Authorization
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token) return respond(res, 401, { error: 'Sign in as a course professor to send course emails.' })

  let smtpConfig
  try {
    smtpConfig = getSmtpConfig(env)
  } catch (error) {
    return respond(res, 503, { error: error.message })
  }

  const body = req.body ?? {}
  const event = body.event
  if (!['module_published', 'pdf_uploaded', 'announcement_published'].includes(event)) {
    return respond(res, 400, { error: 'Unsupported notification event.' })
  }

  const admin = createClient(env.VITE_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  try {
    const { data: authResult, error: authError } = await admin.auth.getUser(token)
    if (
      authError?.name === 'AuthSessionMissingError' ||
      authError?.status === 401 ||
      authError?.status === 403
    ) {
      return respond(res, 401, { error: 'Your session is invalid or has expired.' })
    }
    if (authError) throw authError
    if (!authResult?.user) return respond(res, 401, { error: 'Your session is invalid or has expired.' })

    const target = await loadNotificationTarget(admin, event, body)
    const { data: course, error: courseError } = await admin
      .from('courses')
      .select('id, code, title, archived_at')
      .eq('id', target.courseId)
      .maybeSingle()
    if (courseError) throw courseError
    if (!course || course.archived_at) return respond(res, 409, { error: 'Course is not active.' })

    const { data: professor, error: professorError } = await admin
      .from('course_members')
      .select('user_id')
      .eq('course_id', target.courseId)
      .eq('user_id', authResult.user.id)
      .eq('member_role', 'professor')
      .maybeSingle()
    if (professorError) throw professorError
    if (!professor) return respond(res, 403, { error: 'Only a professor enrolled in this course can notify students.' })

    const { data: roleProfile, error: roleError } = await admin
      .from('profiles')
      .select('role')
      .eq('id', authResult.user.id)
      .maybeSingle()
    if (roleError) throw roleError
    if (roleProfile?.role !== 'professor') return respond(res, 403, { error: 'Only professor accounts can notify students.' })

    const { data: teacherProfile, error: teacherError } = await admin
      .from('profiles')
      .select('full_name')
      .eq('id', target.authorId ?? authResult.user.id)
      .maybeSingle()
    if (teacherError) throw teacherError
    const teacherName = teacherProfile?.full_name?.trim() || 'Your professor'

    const { data: memberships, error: membershipError } = await admin
      .from('course_members')
      .select('user_id')
      .eq('course_id', target.courseId)
      .eq('member_role', 'student')
    if (membershipError) throw membershipError
    const studentIds = memberships.map((membership) => membership.user_id)
    let recipients = []
    if (studentIds.length) {
      const { data: profiles, error: profilesError } = await admin
        .from('profiles')
        .select('id, email')
        .eq('role', 'student')
        .in('id', studentIds)
      if (profilesError) throw profilesError
      recipients = profiles
        .filter((profile) => profile.email?.trim())
        .map((profile) => ({ id: profile.id, email: profile.email.trim() }))
    }

    if (!recipients.length) {
      return respond(res, 200, { recipientCount: 0, sentCount: 0, failedCount: 0, message: 'No enrolled students have an email address on their Scholera account.' })
    }

    const { error: insertError } = await admin
      .from(EMAIL_DELIVERIES_TABLE)
      .upsert(
        recipients.map((recipient) => ({
          event_key: target.eventKey,
          course_id: target.courseId,
          recipient_id: recipient.id,
          status: 'pending',
        })),
        { onConflict: 'event_key,recipient_id', ignoreDuplicates: true },
      )
    if (insertError) throw insertError

    const staleSendingAt = new Date(Date.now() - 10 * 60 * 1000).toISOString()
    const now = new Date().toISOString()
    const { error: staleError } = await admin
      .from(EMAIL_DELIVERIES_TABLE)
      .update({ status: 'failed', error_message: 'Previous email attempt was interrupted. Retry delivery.', updated_at: now })
      .eq('event_key', target.eventKey)
      .eq('status', 'sending')
      .lt('updated_at', staleSendingAt)
    if (staleError) throw staleError

    const currentRecipientIds = new Set(recipients.map((recipient) => recipient.id))
    const { data: existingDeliveries, error: existingError } = await admin
      .from(EMAIL_DELIVERIES_TABLE)
      .select('id, recipient_id, status')
      .eq('event_key', target.eventKey)
    if (existingError) throw existingError
    const departedStudentDeliveryIds = existingDeliveries
      .filter((delivery) => !currentRecipientIds.has(delivery.recipient_id) && ['pending', 'failed'].includes(delivery.status))
      .map((delivery) => delivery.id)
    if (departedStudentDeliveryIds.length) {
      const { error: cancelError } = await admin
        .from(EMAIL_DELIVERIES_TABLE)
        .update({
          status: 'cancelled',
          error_message: 'Student is no longer enrolled in this course.',
          updated_at: new Date().toISOString(),
        })
        .in('id', departedStudentDeliveryIds)
      if (cancelError) throw cancelError
    }

    const { data: claimed, error: claimError } = await admin
      .from(EMAIL_DELIVERIES_TABLE)
      .update({ status: 'sending', error_message: null, updated_at: now })
      .eq('event_key', target.eventKey)
      .in('recipient_id', recipients.map((recipient) => recipient.id))
      .in('status', ['pending', 'failed'])
      .select('id, recipient_id')
    if (claimError) throw claimError

    const recipientById = new Map(recipients.map((recipient) => [recipient.id, recipient]))
    const transporter = nodemailer.createTransport(smtpConfig)
    const appUrl = (env.APP_URL || 'http://localhost:5173').replace(/\/+$/, '')
    const message = buildCourseEmail({
      event,
      course,
      teacherName,
      ...target.content,
      appUrl,
    })
    const outcomes = await Promise.all(
      claimed.map(async (delivery) => {
        const recipient = recipientById.get(delivery.recipient_id)
        if (!recipient) {
          return { delivery, success: false, error: 'Recipient is no longer enrolled in this course.' }
        }
        try {
          await transporter.sendMail({
            from: env.SMTP_FROM,
            to: recipient.email,
            subject: message.subject,
            text: message.text,
            html: message.html,
            messageId: deliveryMessageId(target.eventKey, recipient.id),
          })
          return { delivery, success: true }
        } catch (error) {
          return { delivery, success: false, error: String(error.message || 'SMTP delivery failed').slice(0, 500) }
        }
      }),
    )
    transporter.close()

    const settledAt = new Date().toISOString()
    const deliveryUpdates = await Promise.all(
      outcomes.map(({ delivery, success, error }) =>
        admin
          .from(EMAIL_DELIVERIES_TABLE)
          .update({
            status: success ? 'sent' : 'failed',
            error_message: success ? null : error,
            sent_at: success ? settledAt : null,
            updated_at: settledAt,
          })
          .eq('id', delivery.id)
          .eq('status', 'sending'),
      ),
    )
    const updateError = deliveryUpdates.find((result) => result.error)?.error
    if (updateError) throw updateError

    const { data: deliveryStates, error: statesError } = await admin
      .from(EMAIL_DELIVERIES_TABLE)
      .select('status')
      .eq('event_key', target.eventKey)
    if (statesError) throw statesError
    const sentCount = deliveryStates.filter((delivery) => delivery.status === 'sent').length
    const failedCount = deliveryStates.filter((delivery) => delivery.status === 'failed').length
    const sendingCount = deliveryStates.filter((delivery) => delivery.status === 'sending').length
    const recipientCount = deliveryStates.filter((delivery) => delivery.status !== 'cancelled').length

    return respond(res, 200, {
      recipientCount,
      sentCount,
      failedCount,
      sendingCount,
      message: failedCount
        ? `SMTP accepted ${sentCount} of ${recipientCount} student emails. ${failedCount} failed and can be retried.`
        : sendingCount
          ? `SMTP accepted ${sentCount} of ${recipientCount} student emails; the rest are still processing.`
          : `SMTP accepted ${sentCount} student emails.`,
    })
  } catch (error) {
    console.error('Course email notification failed:', error)
    if (error instanceof InvalidNotificationRequestError) {
      return respond(res, 400, { error: error.message })
    }
    if (error instanceof NotificationConflictError) {
      return respond(res, 409, { error: error.message })
    }
    return respond(res, 500, { error: 'Course emails could not be sent. Check the server logs and retry.' })
  }
}

export default function handler(req, res) {
  return handleCourseNotifications(req, res)
}
