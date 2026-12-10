import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { pluralise } from '../lib/format'

const BATCH_DELAY_MS = 800
const NOTICE_LIFETIME_MS = 9000

/**
 * Subscribes (as the signed-in user) to changes in the course and refreshes the shared
 * course data silently. Authorisation is not done here: Supabase Realtime evaluates the
 * user's RLS policies, so students never receive drafts.
 *
 * - Events are batched, so a professor uploading ten files causes one refresh and one notice.
 * - The subscription is removed on unmount or when the user/role changes.
 * - Unpublishing hides a row from students and RLS sends them no event, so the data is
 *   also refreshed when the tab becomes visible again.
 */
export default function useRealtimeCourse({ enabled, userId, isStudent, courseId, announcementIds, reload }) {
  const [notices, setNotices] = useState([])
  const pendingEvents = useRef([])
  const batchTimer = useRef(null)
  const reloadRef = useRef(reload)
  const announcementIdsRef = useRef(new Set(announcementIds))
  reloadRef.current = reload
  announcementIdsRef.current = new Set(announcementIds)

  const dismissNotice = useCallback((noticeId) => setNotices((current) => current.filter((notice) => notice.id !== noticeId)), [])

  const pushNotice = useCallback(
    (message, to) => {
      const id = crypto.randomUUID()
      setNotices((current) => [...current.slice(-2), { id, message, to }])
      setTimeout(() => dismissNotice(id), NOTICE_LIFETIME_MS)
    },
    [dismissNotice],
  )

  useEffect(() => {
    if (!enabled || !userId || !supabase) return undefined

    const flush = () => {
      batchTimer.current = null
      const events = pendingEvents.current
      pendingEvents.current = []
      if (!events.length) return
      reloadRef.current({ silent: true })
      if (!isStudent) return

      const announcements = events.filter((event) => event.table === 'announcements' && event.row.status === 'published' && event.previousStatus !== 'published')
      const modules = events.filter((event) => event.table === 'modules' && event.row.status === 'published' && event.previousStatus !== 'published')
      const files = events.filter((event) => event.table === 'materials' && event.type === 'INSERT')

      if (announcements.length) {
        pushNotice(announcements.length === 1 ? `New announcement: ${announcements[0].row.title}` : `${announcements.length} new announcements`, '/announcements')
      }
      if (modules.length) {
        pushNotice(modules.length === 1 ? `Week ${modules[0].row.week_number} is now available: ${modules[0].row.title}` : `${modules.length} new modules are available`, '/modules')
      } else if (files.length) {
        pushNotice(`${pluralise(files.length, 'new file')} added to the course`, '/modules')
      }
    }

    const handleChange = (payload) => {
      const row = payload.new && Object.keys(payload.new).length ? payload.new : payload.old
      if (!row) return
      if (payload.table === 'read_receipts' && !announcementIdsRef.current.has(row.announcement_id)) return
      pendingEvents.current.push({ table: payload.table, type: payload.eventType, row, previousStatus: payload.old?.status })
      if (!batchTimer.current) batchTimer.current = setTimeout(flush, BATCH_DELAY_MS)
    }

    const channel = supabase.channel(`course-updates-${userId}-${courseId}`)
    for (const table of ['modules', 'materials', 'announcements']) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `course_id=eq.${courseId}` }, handleChange)
    }
    // The student's own read receipts, so unread counts stay right across tabs and devices.
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'read_receipts', filter: `user_id=eq.${userId}` }, handleChange)
    channel.subscribe()

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') reloadRef.current({ silent: true })
    }
    document.addEventListener('visibilitychange', handleVisibility)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      if (batchTimer.current) clearTimeout(batchTimer.current)
      batchTimer.current = null
      pendingEvents.current = []
      supabase.removeChannel(channel)
    }
  }, [enabled, userId, isStudent, courseId, pushNotice])

  return { notices, dismissNotice }
}
