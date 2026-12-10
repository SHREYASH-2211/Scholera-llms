import { supabase } from '../lib/supabaseClient'
import { fetchAllPages } from '../lib/fetchAllPages'
import { removeStorageObjects } from './storageService'

export async function fetchCourses() {
  return fetchAllPages((start, end) =>
    supabase
      .from('courses')
      .select('id, code, title, term, semester, academic_year, description, current_week, total_weeks, demo_enrollment_count, is_empty_demo, allow_discovery, archived_at', { count: 'exact' })
      .order('is_empty_demo', { ascending: true })
      .order('archived_at', { ascending: true, nullsFirst: true })
      .order('code', { ascending: true })
      .range(start, end),
  )
}

/** Demonstration enrolment figure versus real accounts that can sign in. */
export async function fetchAccountCounts(courseId) {
  const { data, error } = await supabase.rpc('course_account_counts', { p_course_id: courseId })
  if (error) throw error
  return data
}

export async function fetchCourseSummary(courseId) {
  const { data, error } = await supabase.rpc('course_dashboard_summary', { p_course_id: courseId })
  if (error) throw error
  return data
}

export async function fetchCourseStudents(courseId) {
  return fetchAllPages((start, end) =>
    supabase.rpc('list_course_students', { p_course_id: courseId }, { count: 'exact' }).range(start, end),
  )
}

export async function createCourse(course) {
  const { data, error } = await supabase.rpc('create_course', {
    p_title: course.title,
    p_code: course.code,
    p_description: course.description,
    p_semester: course.semester,
    p_academic_year: course.academicYear,
    p_allow_discovery: course.allowDiscovery,
  })
  if (error) throw error
  return data
}

export async function updateCourse(courseId, course) {
  const { error } = await supabase.rpc('update_course_details', {
    p_course_id: courseId,
    p_title: course.title,
    p_code: course.code,
    p_description: course.description,
    p_semester: course.semester,
    p_academic_year: course.academicYear,
    p_allow_discovery: course.allowDiscovery,
  })
  if (error) throw error
}

export async function archiveCourse(courseId) {
  const { error } = await supabase.rpc('archive_course', { p_course_id: courseId })
  if (error) throw error
}

export async function unarchiveCourse(courseId) {
  const { error } = await supabase.rpc('unarchive_course', { p_course_id: courseId })
  if (error) throw error
}

/** Removes stored course files while the professor still owns the course, then deletes the course row. */
export async function deleteCourse(courseId) {
  const materialRows = await fetchAllPages((start, end) =>
    supabase
      .from('materials')
      .select('storage_path', { count: 'exact' })
      .eq('course_id', courseId)
      .range(start, end),
  )

  const paths = materialRows.map((row) => row.storage_path).filter(Boolean)
  const orphanedPaths = []
  for (let index = 0; index < paths.length; index += 100) {
    const failed = await removeStorageObjects(paths.slice(index, index + 100))
    orphanedPaths.push(...failed)
  }

  const { error } = await supabase.rpc('delete_course', { p_course_id: courseId })
  if (error) throw error

  return { orphanedPaths }
}

export async function getCourseEnrollmentCode(courseId) {
  const { data, error } = await supabase.rpc('get_course_enrollment_code', { p_course_id: courseId })
  if (error) throw error
  return data
}

export async function regenerateCourseEnrollmentCode(courseId) {
  const { data, error } = await supabase.rpc('regenerate_course_enrollment_code', { p_course_id: courseId })
  if (error) throw error
  return data
}

export async function searchDiscoverableCourses(query) {
  const { data, error } = await supabase.rpc('discover_courses', { p_query: query })
  if (error) throw error
  return data
}

export async function enrollInCourse(code) {
  const { data, error } = await supabase.rpc('enroll_course', { p_code: code })
  if (error) throw error
  return data
}

export async function leaveCourse(courseId, userId) {
  const { data, error } = await supabase
    .from('course_members')
    .delete()
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .eq('member_role', 'student')
    .select('course_id')
    .single()
  if (error) throw error
  return data
}
