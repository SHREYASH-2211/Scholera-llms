import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/fetchAllPages'
import { removeStorageObjects } from './storageService'

const MODULE_COLUMNS = 'id, course_id, week_number, title, description, status, published_at, created_at, updated_at'

function friendlyModuleError(error, weekNumber) {
  if (error?.code === '23505') {
    return new Error(`Week ${weekNumber} already has a module. Choose a different week number.`)
  }
  return error
}

export async function fetchModules(courseId) {
  return fetchAllPages((start, end) =>
    supabase
      .from('modules')
      .select(MODULE_COLUMNS, { count: 'exact' })
      .eq('course_id', courseId)
      .order('week_number', { ascending: true })
      .range(start, end),
  )
}

export async function createModule({ courseId, title, description, weekNumber }) {
  const { data, error } = await supabase
    .from('modules')
    .insert({ course_id: courseId, title: title.trim(), description: description.trim(), week_number: weekNumber })
    .select(MODULE_COLUMNS)
    .single()
  if (error) throw friendlyModuleError(error, weekNumber)
  return data
}

export async function updateModule(moduleId, { title, description, weekNumber }) {
  const { data, error } = await supabase
    .from('modules')
    .update({ title: title.trim(), description: description.trim(), week_number: weekNumber })
    .eq('id', moduleId)
    .select(MODULE_COLUMNS)
    .single()
  if (error) throw friendlyModuleError(error, weekNumber)
  return data
}

/** Removes the module (its materials cascade in the database), then the stored files. */
export async function deleteModule(moduleId) {
  const { data: materialRows, error: lookupError } = await supabase
    .from('materials')
    .select('storage_path')
    .eq('module_id', moduleId)
  if (lookupError) throw lookupError

  const { error } = await supabase.from('modules').delete().eq('id', moduleId)
  if (error) throw error

  const orphanedPaths = await removeStorageObjects(materialRows.map((row) => row.storage_path))
  return { orphanedPaths }
}

export async function unpublishModule(moduleId) {
  const { error } = await supabase.from('modules').update({ status: 'draft' }).eq('id', moduleId)
  if (error) throw error
}

/** One database transaction: publishes the module and, optionally, creates its announcement. */
export async function publishModule(moduleId, { announce = false, announcementTitle = null, announcementBody = null } = {}) {
  const { data, error } = await supabase.rpc('publish_module', {
    p_module_id: moduleId,
    p_announce: announce,
    p_announcement_title: announce ? announcementTitle : null,
    p_announcement_body: announce ? announcementBody : null,
  })
  if (error) throw error
  return data
}
