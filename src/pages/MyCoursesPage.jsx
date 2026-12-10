import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Archive, ArchiveRestore, BookOpen, Clipboard, GraduationCap, Plus, Search, Trash2, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCourse } from '../context/CourseContext'
import {
  archiveCourse,
  createCourse,
  deleteCourse,
  enrollInCourse,
  fetchCourseStudents,
  fetchCourseSummary,
  getCourseEnrollmentCode,
  leaveCourse,
  regenerateCourseEnrollmentCode,
  searchDiscoverableCourses,
  unarchiveCourse,
  updateCourse,
} from '../services/courseService'
import { describeError, pluralise } from '../lib/format'
import Banner, { EmptyState, Spinner } from '../components/ui/Feedback'
import Button from '../components/ui/Button'
import Modal, { ConfirmDialog } from '../components/ui/Modal'
import { SelectField, TextArea, TextField } from '../components/ui/FormFields'

const EMPTY_FORM = {
  title: '',
  code: '',
  description: '',
  semester: 'Autumn',
  academicYear: new Date().getFullYear(),
  allowDiscovery: false,
}

function courseFormValues(course) {
  return {
    title: course.title,
    code: course.code,
    description: course.description ?? '',
    semester: course.semester || course.term?.split(' ')[0] || 'Autumn',
    academicYear: course.academic_year || new Date().getFullYear(),
    allowDiscovery: Boolean(course.allow_discovery),
  }
}

function CourseForm({ initialValue, isCreate, isBusy, error, onSubmit, onCancel }) {
  const [values, setValues] = useState(initialValue)
  const set = (key) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setValues((current) => ({ ...current, [key]: value }))
  }
  const submit = (event) => {
    event.preventDefault()
    onSubmit({ ...values, academicYear: Number(values.academicYear) })
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <TextField label="Course name" value={values.title} onChange={set('title')} maxLength={120} required autoFocus />
      <TextField label="Subject code" value={values.code} onChange={set('code')} maxLength={30} required autoCapitalize="characters" />
      <TextArea label="Description" value={values.description} onChange={set('description')} maxLength={2000} rows={3} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Semester" value={values.semester} onChange={set('semester')} required>
          {['Spring', 'Summer', 'Autumn', 'Winter'].map((semester) => <option key={semester}>{semester}</option>)}
        </SelectField>
        <TextField label="Academic year" type="number" min="2000" max="2100" value={values.academicYear} onChange={set('academicYear')} required />
      </div>
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" checked={values.allowDiscovery} onChange={set('allowDiscovery')} className="mt-0.5 h-5 w-5 accent-navy" />
        <span>
          <span className="font-medium">Allow course discovery</span>
          <span className="mt-0.5 block text-xs text-muted">Show basic course details in student search. The enrollment code is never shown there.</span>
        </span>
      </label>
      {error && <Banner variant="error" title="Course could not be saved">{error}</Banner>}
      <div className="flex flex-col-reverse gap-2 border-t border-line pt-3 sm:flex-row sm:justify-end">
        <Button onClick={onCancel} disabled={isBusy}>Cancel</Button>
        <Button type="submit" variant="primary" isLoading={isBusy}>{isBusy ? 'Saving…' : isCreate ? 'Create course' : 'Save changes'}</Button>
      </div>
    </form>
  )
}

export default function MyCoursesPage() {
  const navigate = useNavigate()
  const { isProfessor, profile } = useAuth()
  const { courses, reload, selectCourse } = useCourse()
  const [summaries, setSummaries] = useState({})
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [pageError, setPageError] = useState('')
  const [pageNotice, setPageNotice] = useState('')
  const [dialog, setDialog] = useState(null)
  const [formBusy, setFormBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [codes, setCodes] = useState({})
  const [codeMessage, setCodeMessage] = useState('')
  const [courseFilter, setCourseFilter] = useState('')
  const [archiveFilter, setArchiveFilter] = useState('all') // all | active | archived
  const [archiveConfirm, setArchiveConfirm] = useState(null)
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [archiveError, setArchiveError] = useState('')
  const [unarchiveConfirm, setUnarchiveConfirm] = useState(null)
  const [unarchiveBusy, setUnarchiveBusy] = useState(false)
  const [unarchiveError, setUnarchiveError] = useState('')
  const [deleteConfirm, setDeleteConfirm] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [rotateConfirm, setRotateConfirm] = useState(null)
  const [rotateBusy, setRotateBusy] = useState(false)
  const [leaveConfirm, setLeaveConfirm] = useState(null)
  const [leaveBusy, setLeaveBusy] = useState(false)
  const [studentList, setStudentList] = useState({})
  const [studentListLoading, setStudentListLoading] = useState(null)
  const [joinCode, setJoinCode] = useState('')
  const [joinBusy, setJoinBusy] = useState(false)
  const [joinMessage, setJoinMessage] = useState(null)
  const [discoveryQuery, setDiscoveryQuery] = useState('')
  const [discoveryCourses, setDiscoveryCourses] = useState([])
  const [discoveryBusy, setDiscoveryBusy] = useState(false)
  const [discoveryError, setDiscoveryError] = useState('')
  const [hasSearchedDiscovery, setHasSearchedDiscovery] = useState(false)

  useEffect(() => {
    let active = true
    setSummaryLoading(true)
    Promise.all(courses.map(async (course) => [course.id, await fetchCourseSummary(course.id)]))
      .then((entries) => {
        if (active) setSummaries(Object.fromEntries(entries))
      })
      .catch((error) => {
        if (active) setPageError(describeError(error, 'Could not load course details.'))
      })
      .finally(() => {
        if (active) setSummaryLoading(false)
      })
    return () => { active = false }
  }, [courses])

  const activeCourseCount = useMemo(() => courses.filter((course) => !course.archived_at).length, [courses])
  const archivedCourseCount = courses.length - activeCourseCount

  const visibleCourses = useMemo(() => {
    const search = courseFilter.trim().toLowerCase()
    return courses.filter((course) => {
      if (isProfessor) {
        if (archiveFilter === 'active' && course.archived_at) return false
        if (archiveFilter === 'archived' && !course.archived_at) return false
      }
      return !search || course.title.toLowerCase().includes(search) || course.code.toLowerCase().includes(search)
    })
  }, [courses, courseFilter, isProfessor, archiveFilter])

  const openCourse = (course) => {
    selectCourse(course.id)
    navigate('/modules')
  }

  const openCreateDialog = () => {
    setFormError('')
    setDialog({ mode: 'create', initialValue: { ...EMPTY_FORM } })
  }

  const openEditDialog = (course) => {
    setFormError('')
    setDialog({ mode: 'edit', course, initialValue: courseFormValues(course) })
  }

  const saveCourse = async (values) => {
    setFormBusy(true)
    setFormError('')
    try {
      if (dialog.mode === 'create') {
        const result = await createCourse(values)
        setCodes((current) => ({ ...current, [result.course_id]: result.enrollment_code }))
        setPageNotice('Course created. Share its enrollment code with students.')
      } else {
        await updateCourse(dialog.course.id, values)
        setPageNotice('Course details saved.')
      }
      setDialog(null)
      await reload({ silent: true })
    } catch (error) {
      setFormError(describeError(error, 'Could not save this course.'))
    } finally {
      setFormBusy(false)
    }
  }

  const copyEnrollmentCode = async (courseId) => {
    setCodeMessage('')
    try {
      const code = codes[courseId] || await getCourseEnrollmentCode(courseId)
      setCodes((current) => ({ ...current, [courseId]: code }))
      await navigator.clipboard.writeText(code)
      setCodeMessage('Enrollment code copied.')
    } catch (error) {
      setCodeMessage(describeError(error, 'Could not copy the enrollment code.'))
    }
  }

  const confirmRotateEnrollmentCode = async () => {
    if (!rotateConfirm) return
    setRotateBusy(true)
    setCodeMessage('')
    try {
      const code = await regenerateCourseEnrollmentCode(rotateConfirm.id)
      setCodes((current) => ({ ...current, [rotateConfirm.id]: code }))
      try {
        await navigator.clipboard.writeText(code)
        setCodeMessage('New enrollment code generated and copied.')
      } catch {
        setCodeMessage('New enrollment code generated. Copy it from the displayed code field.')
      }
      setRotateConfirm(null)
    } catch (error) {
      setCodeMessage(describeError(error, 'Could not regenerate the enrollment code.'))
    } finally {
      setRotateBusy(false)
    }
  }

  const loadStudents = async (courseId) => {
    setStudentListLoading(courseId)
    try {
      const rows = await fetchCourseStudents(courseId)
      setStudentList((current) => ({ ...current, [courseId]: rows }))
    } catch (error) {
      setPageError(describeError(error, 'Could not load the enrolled students.'))
    } finally {
      setStudentListLoading(null)
    }
  }

  const confirmArchive = async () => {
    if (!archiveConfirm) return
    setArchiveBusy(true)
    setArchiveError('')
    try {
      await archiveCourse(archiveConfirm.id)
      setArchiveConfirm(null)
      setPageNotice(`${archiveConfirm.title} has been archived. Student access is disabled.`)
      await reload({ silent: true })
    } catch (error) {
      setArchiveError(describeError(error, 'Could not archive this course.'))
    } finally {
      setArchiveBusy(false)
    }
  }

  const confirmUnarchive = async () => {
    if (!unarchiveConfirm) return
    setUnarchiveBusy(true)
    setUnarchiveError('')
    try {
      await unarchiveCourse(unarchiveConfirm.id)
      setUnarchiveConfirm(null)
      setPageNotice(`${unarchiveConfirm.title} has been restored from the archive. Enrolled students can access it again.`)
      await reload({ silent: true })
    } catch (error) {
      setUnarchiveError(describeError(error, 'Could not unarchive this course.'))
    } finally {
      setUnarchiveBusy(false)
    }
  }

  const confirmDeleteCourse = async () => {
    if (!deleteConfirm) return
    setDeleteBusy(true)
    setDeleteError('')
    try {
      const { orphanedPaths } = await deleteCourse(deleteConfirm.id)
      const deletedTitle = deleteConfirm.title
      setDeleteConfirm(null)
      setPageNotice(
        orphanedPaths.length
          ? `${deletedTitle} was deleted, but ${pluralise(orphanedPaths.length, 'stored file')} could not be removed from storage.`
          : `${deletedTitle} and all of its modules, materials, and announcements were permanently deleted.`,
      )
      await reload({ silent: true })
    } catch (error) {
      setDeleteError(describeError(error, 'Could not delete this course.'))
    } finally {
      setDeleteBusy(false)
    }
  }

  const joinCourse = async (event) => {
    event.preventDefault()
    setJoinBusy(true)
    setJoinMessage(null)
    try {
      const result = await enrollInCourse(joinCode.trim())
      const messages = {
        invalid_code: { variant: 'error', text: 'That enrollment code is not valid. Check it and try again.' },
        rate_limited: { variant: 'error', text: 'Too many incorrect attempts. Please wait 15 minutes before trying again.' },
        archived: { variant: 'error', text: 'This course has been archived and is no longer accepting students.' },
        already_enrolled: { variant: 'warning', text: 'You are already enrolled in this course.' },
      }
      if (result.status !== 'joined') {
        setJoinMessage(messages[result.status] || { variant: 'error', text: 'The course could not be joined.' })
        return
      }
      setJoinCode('')
      setJoinMessage({ variant: 'success', text: 'Enrollment successful. The course is now in My Courses.' })
      await reload({ silent: true })
    } catch (error) {
      setJoinMessage({ variant: 'error', text: describeError(error, 'Could not join this course.') })
    } finally {
      setJoinBusy(false)
    }
  }

  const searchCourses = async (event) => {
    event.preventDefault()
    setDiscoveryBusy(true)
    setDiscoveryError('')
    setHasSearchedDiscovery(true)
    try {
      setDiscoveryCourses(await searchDiscoverableCourses(discoveryQuery.trim()))
    } catch (error) {
      setDiscoveryError(describeError(error, 'Could not search discoverable courses.'))
    } finally {
      setDiscoveryBusy(false)
    }
  }

  const confirmLeaveCourse = async () => {
    if (!leaveConfirm) return
    setLeaveBusy(true)
    try {
      await leaveCourse(leaveConfirm.id, profile.id)
      setPageNotice(`You left ${leaveConfirm.title}.`)
      setLeaveConfirm(null)
      await reload({ silent: true })
    } catch (error) {
      setPageError(describeError(error, 'Could not leave this course.'))
    } finally {
      setLeaveBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Scholera</p>
          <h1 className="mt-1 text-2xl font-semibold text-ink">My Courses</h1>
          <p className="mt-1 text-sm text-muted">
            {isProfessor ? 'Manage your courses and share enrollment codes.' : 'Open an enrolled course or join another course.'}
          </p>
        </div>
        {isProfessor && <Button variant="primary" icon={Plus} onClick={openCreateDialog}>Create course</Button>}
      </header>

      {pageError && <Banner variant="error" title="Action could not be completed" onDismiss={() => setPageError('')}>{pageError}</Banner>}
      {pageNotice && <Banner variant="success" title="Done" onDismiss={() => setPageNotice('')}>{pageNotice}</Banner>}
      {codeMessage && (
        <Banner variant={codeMessage.startsWith('Could not') ? 'error' : 'success'} title="Enrollment code" onDismiss={() => setCodeMessage('')}>
          {codeMessage}
        </Banner>
      )}

      {isProfessor ? (
        <section aria-labelledby="managed-courses-heading" className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="managed-courses-heading" className="text-base font-semibold text-ink">Courses you manage</h2>
              {archivedCourseCount > 0 && (
                <div role="group" aria-label="Filter courses by archive status" className="flex gap-1.5">
                  {[
                    { value: 'all', label: `All (${courses.length})` },
                    { value: 'active', label: `Active (${activeCourseCount})` },
                    { value: 'archived', label: `Archived (${archivedCourseCount})` },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={archiveFilter === option.value}
                      onClick={() => setArchiveFilter(option.value)}
                      className={`min-h-11 rounded border px-2.5 text-sm font-medium tabular-nums sm:min-h-8 sm:text-[13px] ${
                        archiveFilter === option.value ? 'border-navy bg-navy text-white' : 'border-line bg-white text-ink hover:border-navy-200 hover:bg-navy-50'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {courses.length > 1 && (
              <label className="relative block w-full sm:max-w-xs">
                <span className="sr-only">Filter your courses</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} placeholder="Search your courses" className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-base focus:border-navy sm:text-sm" />
              </label>
            )}
          </div>
          {summaryLoading && <Spinner label="Loading course details…" />}
          {!courses.length && (
            <EmptyState icon={GraduationCap} title="No courses yet">
              Create a course to organise modules and announcements, then share its enrollment code with students.
            </EmptyState>
          )}
          {courses.length > 0 && !visibleCourses.length && (
            <EmptyState
              title="No courses match this view"
              action={
                <Button
                  onClick={() => {
                    setCourseFilter('')
                    setArchiveFilter('all')
                  }}
                >
                  Show all courses
                </Button>
              }
            >
              Try a different course name, subject code, or status filter.
            </EmptyState>
          )}
          <div className="space-y-3">
            {visibleCourses.map((course) => {
              const summary = summaries[course.id]
              const code = codes[course.id]
              const isArchived = Boolean(course.archived_at)
              return (
                <article key={course.id} className={`grid gap-4 rounded border border-l-4 border-line bg-white p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start ${isArchived ? 'border-l-warning' : 'border-l-navy'}`}>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-sm border border-navy-200 bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy">{course.code}</span>
                      <h3 className="text-base font-semibold text-ink">{course.title}</h3>
                      {isArchived && <span className="rounded-sm border border-warning bg-warning-bg px-2 py-0.5 text-xs font-medium text-warning">Archived</span>}
                    </div>
                    <p className="mt-1 text-sm text-muted">{course.semester || course.term} {course.academic_year || ''}</p>
                    <p className="mt-1.5 text-sm tabular-nums text-muted">
                      {summary ? `${pluralise(summary.student_count, 'student')} · ${pluralise(summary.module_count, 'module')}` : 'Loading enrollment and module counts…'}
                      {course.is_empty_demo && <span className="ml-2 rounded-sm border border-line bg-surface px-1.5 py-0.5 text-xs">Empty-course demonstration</span>}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button size="sm" icon={Clipboard} onClick={() => copyEnrollmentCode(course.id)}>Copy enrollment code</Button>
                      <Button size="sm" onClick={() => setRotateConfirm(course)}>Regenerate code</Button>
                      {code && (
                        <input aria-label={`Enrollment code for ${course.title}`} readOnly value={code} onFocus={(event) => event.target.select()} className="min-h-10 w-full rounded border border-line bg-surface px-2.5 font-mono text-xs text-ink sm:w-64" />
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    <Button size="sm" variant="primary" icon={BookOpen} onClick={() => openCourse(course)}>Open course</Button>
                    <Button size="sm" onClick={() => openEditDialog(course)}>Edit</Button>
                    <Button size="sm" icon={Users} onClick={() => loadStudents(course.id)} isLoading={studentListLoading === course.id}>Students</Button>
                    {isArchived ? (
                      <Button
                        size="sm"
                        icon={ArchiveRestore}
                        onClick={() => {
                          setUnarchiveError('')
                          setUnarchiveConfirm(course)
                        }}
                      >
                        Unarchive
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        icon={Archive}
                        onClick={() => {
                          setArchiveError('')
                          setArchiveConfirm(course)
                        }}
                      >
                        Archive
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger"
                      icon={Trash2}
                      onClick={() => {
                        setDeleteError('')
                        setDeleteConfirm(course)
                      }}
                    >
                      Delete
                    </Button>
                  </div>
                  {studentList[course.id] && (
                    <div className="border-t border-line pt-3 lg:col-span-2">
                      <h4 className="text-sm font-semibold text-ink">Enrolled students ({studentList[course.id].length})</h4>
                      {studentList[course.id].length ? (
                        <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {studentList[course.id].map((student) => (
                            <li key={student.user_id} className="min-w-0 border-l-2 border-navy-200 pl-3 text-sm">
                              <span className="block truncate font-medium text-ink">{student.full_name}</span>
                              <span className="block truncate text-xs text-muted">{student.email}</span>
                            </li>
                          ))}
                        </ul>
                      ) : <p className="mt-2 text-sm text-muted">No students have enrolled yet.</p>}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      ) : (
        <>
          <section aria-labelledby="joined-courses-heading" className="space-y-3">
            <h2 id="joined-courses-heading" className="text-base font-semibold text-ink">Your enrolled courses</h2>
            {!courses.length && (
              <EmptyState icon={GraduationCap} title="You haven't joined a course yet">
                Enter an enrollment code below, or find courses that allow discovery.
              </EmptyState>
            )}
            {courses.length > 0 && (
              <div className="space-y-3">
                {visibleCourses.map((course) => {
                  const summary = summaries[course.id]
                  return (
                    <article key={course.id} className="flex flex-col gap-3 rounded border border-l-4 border-line border-l-navy bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-sm border border-navy-200 bg-navy-50 px-2 py-0.5 text-xs font-semibold text-navy">{course.code}</span>
                          <h3 className="text-base font-semibold text-ink">{course.title}</h3>
                        </div>
                        <p className="mt-1 text-sm text-muted">{course.semester || course.term} {course.academic_year || ''} · Professor {summary?.professor_name || '—'}</p>
                        <p className="mt-1 text-sm tabular-nums text-muted">
                          {summary ? pluralise(summary.unread_count, 'unread announcement') : 'Loading announcements…'}
                          {course.is_empty_demo && <span className="ml-2 rounded-sm border border-line bg-surface px-1.5 py-0.5 text-xs">Empty-course demonstration</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button variant="primary" icon={BookOpen} onClick={() => openCourse(course)}>Open course</Button>
                        <Button onClick={() => setLeaveConfirm(course)}>Leave</Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="join-course-heading" className="grid gap-4 border-t border-line pt-5 lg:grid-cols-2">
            <div className="space-y-3 rounded border border-line bg-white p-4">
              <h2 id="join-course-heading" className="text-base font-semibold text-ink">Join with an enrollment code</h2>
              <p className="text-sm text-muted">Ask the professor for the current code. Codes are checked securely by the database.</p>
              <form onSubmit={joinCourse} className="flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="enrollment-code">Enrollment code</label>
                <input id="enrollment-code" value={joinCode} onChange={(event) => setJoinCode(event.target.value)} required autoComplete="off" className="min-h-11 min-w-0 flex-1 rounded border border-line bg-white px-3 font-mono text-base focus:border-navy sm:text-sm" placeholder="Enter enrollment code" />
                <Button type="submit" variant="primary" isLoading={joinBusy} disabled={joinBusy}>{joinBusy ? 'Joining…' : 'Join course'}</Button>
              </form>
              {joinMessage && <Banner variant={joinMessage.variant} title={joinMessage.variant === 'success' ? 'Enrollment complete' : 'Enrollment not completed'}>{joinMessage.text}</Banner>}
            </div>

            <div className="space-y-3 rounded border border-line bg-white p-4">
              <h2 className="text-base font-semibold text-ink">Discover courses</h2>
              <p className="text-sm text-muted">Only courses whose professors allow discovery appear here. Enrollment still requires a code.</p>
              <form onSubmit={searchCourses} className="flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="course-discovery-search">Search course name, subject code or professor</label>
                <input id="course-discovery-search" value={discoveryQuery} onChange={(event) => setDiscoveryQuery(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded border border-line bg-white px-3 text-base focus:border-navy sm:text-sm" placeholder="Course name, code or professor" />
                <Button type="submit" icon={Search} isLoading={discoveryBusy} disabled={discoveryBusy}>Search</Button>
              </form>
              {discoveryError && <Banner variant="error" title="Search failed">{discoveryError}</Banner>}
              {hasSearchedDiscovery && !discoveryError && (
                discoveryCourses.length ? (
                  <ul className="divide-y divide-line border-y border-line bg-white">
                    {discoveryCourses.map((course) => (
                      <li key={course.id} className="px-3 py-3">
                        <p className="font-medium text-ink">{course.title} <span className="text-xs font-normal text-muted">({course.code})</span></p>
                        <p className="mt-1 text-sm text-muted">{course.semester} {course.academic_year} · Professor {course.professor_name} · {pluralise(course.student_count, 'student')}</p>
                      </li>
                    ))}
                  </ul>
                ) : <EmptyState title="No discoverable courses found">Try a different search or ask your professor for an enrollment code.</EmptyState>
              )}
            </div>
          </section>
        </>
      )}

      <Modal isOpen={Boolean(dialog)} onClose={() => !formBusy && setDialog(null)} title={dialog?.mode === 'create' ? 'Create course' : 'Edit course'} isBusy={formBusy}>
        {dialog && (
          <CourseForm
            key={dialog.mode + (dialog.course?.id || '')}
            initialValue={dialog.initialValue}
            isCreate={dialog.mode === 'create'}
            isBusy={formBusy}
            error={formError}
            onSubmit={saveCourse}
            onCancel={() => setDialog(null)}
          />
        )}
      </Modal>
      <ConfirmDialog
        isOpen={Boolean(archiveConfirm)}
        onClose={() => !archiveBusy && setArchiveConfirm(null)}
        onConfirm={confirmArchive}
        title="Archive course"
        message={`Archive ${archiveConfirm?.title || 'this course'}? Students will lose access to its content and the enrollment code will stop working. The course and its files will not be deleted, and you can unarchive it later.`}
        confirmLabel="Archive course"
        isDanger
        isBusy={archiveBusy}
        errorMessage={archiveError}
      />
      <ConfirmDialog
        isOpen={Boolean(unarchiveConfirm)}
        onClose={() => !unarchiveBusy && setUnarchiveConfirm(null)}
        onConfirm={confirmUnarchive}
        title="Unarchive course"
        message={`Unarchive ${unarchiveConfirm?.title || 'this course'}? Enrolled students will regain access to its published modules and announcements, and its enrollment code will work again.`}
        confirmLabel="Unarchive course"
        isBusy={unarchiveBusy}
        errorMessage={unarchiveError}
      />
      <ConfirmDialog
        isOpen={Boolean(deleteConfirm)}
        onClose={() => !deleteBusy && setDeleteConfirm(null)}
        onConfirm={confirmDeleteCourse}
        title="Delete this course?"
        message={
          deleteConfirm &&
          `Permanently delete ${deleteConfirm.title} (${deleteConfirm.code})? This will remove ${pluralise(summaries[deleteConfirm.id]?.module_count ?? 0, 'module')}, all uploaded files, all announcements, and ${pluralise(summaries[deleteConfirm.id]?.student_count ?? 0, 'student enrollment')}. This cannot be undone.`
        }
        confirmLabel="Delete course"
        isDanger
        isBusy={deleteBusy}
        errorMessage={deleteError}
      />
      <ConfirmDialog
        isOpen={Boolean(rotateConfirm)}
        onClose={() => !rotateBusy && setRotateConfirm(null)}
        onConfirm={confirmRotateEnrollmentCode}
        title="Regenerate enrollment code?"
        message={`Regenerate the enrollment code for ${rotateConfirm?.title || 'this course'}? The current code will stop working immediately.`}
        confirmLabel="Regenerate code"
        isDanger
        isBusy={rotateBusy}
      />
      <ConfirmDialog
        isOpen={Boolean(leaveConfirm)}
        onClose={() => !leaveBusy && setLeaveConfirm(null)}
        onConfirm={confirmLeaveCourse}
        title="Leave course?"
        message={`Leave ${leaveConfirm?.title || 'this course'}? You will lose access to its modules and announcements.`}
        confirmLabel="Leave course"
        isDanger
        isBusy={leaveBusy}
      />
    </div>
  )
}
