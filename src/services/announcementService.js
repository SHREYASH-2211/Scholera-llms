import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/fetchAllPages'

const ANNOUNCEMENT_COLUMNS = 'id, course_id, module_id, title, body, status, published_at, created_at, updated_at'

export async function fetchAnnouncements(courseId) {
  return fetchAllPages((start, end) =>
    supabase
      .from('announcements')
      .select(ANNOUNCEMENT_COLUMNS, { count: 'exact' })
      .eq('course_id', courseId)
      .order('published_at', { ascending: false, nullsFirst: true })
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(start, end),
  )
}

export async function fetchReadAnnouncementIds(userId) {
  const rows = await fetchAllPages((start, end) =>
    supabase.from('read_receipts').select('announcement_id', { count: 'exact' }).eq('user_id', userId).order('announcement_id').range(start, end),
  )
  return rows.map((row) => row.announcement_id)
}

/**
 * Creates or updates an announcement. Publishing is a single write, so a failure leaves
 * the previous draft untouched and the form contents can simply be retried.
 */
export async function saveAnnouncement({ id, courseId, title, body, moduleId, publish = false }) {
  const fields = {
    title: title.trim(),
    body: body.trim(),
    module_id: moduleId || null,
    status: publish ? 'published' : 'draft',
  }
  const query = id
    ? supabase.from('announcements').update(fields).eq('id', id)
    : supabase.from('announcements').insert({ ...fields, course_id: courseId })
  const { data, error } = await query.select(ANNOUNCEMENT_COLUMNS).single()
  if (error) throw error
  return data
}

export async function deleteAnnouncement(announcementId) {
  const { error } = await supabase.from('announcements').delete().eq('id', announcementId)
  if (error) throw error
}

export async function markAnnouncementRead(announcementId, userId) {
  const { error } = await supabase
    .from('read_receipts')
    .upsert({ announcement_id: announcementId, user_id: userId }, { onConflict: 'announcement_id,user_id', ignoreDuplicates: true })
  if (error) throw error
}

export async function markAnnouncementUnread(announcementId, userId) {
  const { error } = await supabase
    .from('read_receipts')
    .delete()
    .eq('announcement_id', announcementId)
    .eq('user_id', userId)
  if (error) throw error
}

export async function markAnnouncementsRead(announcementIds, userId) {
  if (!announcementIds.length) return
  const { error } = await supabase
    .from('read_receipts')
    .upsert(
      announcementIds.map((announcementId) => ({ announcement_id: announcementId, user_id: userId })),
      { onConflict: 'announcement_id,user_id', ignoreDuplicates: true },
    )
  if (error) throw error
}
