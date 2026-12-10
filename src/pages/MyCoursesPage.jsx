import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Archive, BookOpen, Clipboard, GraduationCap, Plus, Search, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useCourse } from '../context/CourseContext'
import {
  archiveCourse,
  createCourse,
  enrollInCourse,
  fetchCourseStudents,
  fetchCourseSummary,
  getCourseEnrollmentCode,
  leaveCourse,
  regenerateCourseEnrollmentCode,
  searchDiscoverableCourses,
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
  const [archiveConfirm, setArchiveConfirm] = useState(null)
  const [archiveBusy, setArchiveBusy] = useState(false)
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

  const visibleCourses = useMemo(() => {
    const search = courseFilter.trim().toLowerCase()
    return courses.filter((course) => (
      !search || course.title.toLowerCase().includes(search) || course.code.toLowerCase().includes(search)
    ))
  }, [courses, courseFilter])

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

  const rotateEnrollmentCode = async (course) => {
    if (!window.confirm(`Regenerate the enrollment code for ${course.title}? The current code will stop working.`)) return
    setCodeMessage('')
    try {
      const code = await regenerateCourseEnrollmentCode(course.id)
      setCodes((current) => ({ ...current, [course.id]: code }))
      try {
        await navigator.clipboard.writeText(code)
        setCodeMessage('New enrollment code generated and copied.')
      } catch {
        setCodeMessage('New enrollment code generated. Copy it from the displayed code field.')
      }
    } catch (error) {
      setCodeMessage(describeError(error, 'Could not regenerate the enrollment code.'))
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
    try {
      await archiveCourse(archiveConfirm.id)
      setArchiveConfirm(null)
      setPageNotice(`${archiveConfirm.title} has been archived. Student access is disabled.`)
      await reload({ silent: true })
    } catch (error) {
      setPageError(describeError(error, 'Could not archive this course.'))
    } finally {
      setArchiveBusy(false)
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

  const leave = async (course) => {
    if (!window.confirm(`Leave ${course.title}? You will lose access to its modules and announcements.`)) return
    try {
      await leaveCourse(course.id, profile.id)
      setPageNotice(`You left ${course.title}.`)
      await reload({ silent: true })
    } catch (error) {
      setPageError(describeError(error, 'Could not leave this course.'))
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
            <h2 id="managed-courses-heading" className="text-base font-semibold text-ink">Courses you manage</h2>
            {courses.length > 1 && (
              <label className="relative block w-full sm:max-w-xs">
                <span className="sr-only">Filter your courses</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input value={courseFilter} onChange={(event) => setCourseFilter(event.target.value)} placeholder="Search your courses" className="min-h-11 w-full rounded border border-line bg-white pl-9 pr-3 text-sm focus:border-navy" />
              </label>
            )}
          </div>
          {summaryLoading && <Spinner label="Loading course details…" />}
          {!courses.length && (
            <EmptyState icon={GraduationCap} title="No courses yet">
              Create a course to organise modules and announcements, then share its enrollment code with students.
            </EmptyState>
          )}
          {courses.length > 0 && !visibleCourses.length && <EmptyState title="No courses match this search">Try a course name or subject code.</EmptyState>}
          <div className="divide-y divide-line border-y border-line bg-white">
            {visibleCourses.map((course) => {
              const summary = summaries[course.id]
              const code = codes[course.id]
              return (
                <article key={course.id} className="grid gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-ink">{course.title}</h3>
                      <span className="rounded-sm border border-line px-2 py-0.5 text-xs font-medium text-muted">{course.code}</span>
                      {course.archived_at && <span className="rounded-sm border border-warning px-2 py-0.5 text-xs font-medium text-warning">Archived</span>}
                    </div>
                    <p className="mt-1 text-sm text-muted">{course.semester || course.term} {course.academic_year || ''}</p>
                    <p className="mt-2 text-sm text-muted">
                      {summary ? `${pluralise(summary.student_count, 'student')} · ${pluralise(summary.module_count, 'module')}` : 'Loading enrollment and module counts…'}
                      {course.is_empty_demo && <span className="ml-2 text-xs">Empty-course demonstration</span>}
                      {course.demo_enrollment_count > 0 && <span className="ml-2 text-xs">Simulated class size: {course.demo_enrollment_count}; actual enrollment shown separately.</span>}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Button size="sm" icon={Clipboard} onClick={() => copyEnrollmentCode(course.id)}>Copy enrollment code</Button>
                      <Button size="sm" onClick={() => rotateEnrollmentCode(course)}>Regenerate code</Button>
                      {code && (
                        <input aria-label={`Enrollment code for ${course.title}`} readOnly value={code} onFocus={(event) => event.target.select()} className="min-h-10 w-full rounded border border-line bg-surface px-2 font-mono text-xs text-ink sm:w-64" />
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    <Button size="sm" icon={BookOpen} onClick={() => openCourse(course)}>Open course</Button>
                    <Button size="sm" onClick={() => openEditDialog(course)}>Edit</Button>
                    <Button size="sm" icon={Users} onClick={() => loadStudents(course.id)} isLoading={studentListLoading === course.id}>Students</Button>
                    {!course.archived_at && <Button size="sm" icon={Archive} onClick={() => setArchiveConfirm(course)}>Archive</Button>}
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
              <div className="divide-y divide-line border-y border-line bg-white">
                {visibleCourses.map((course) => {
                  const summary = summaries[course.id]
                  return (
                    <article key={course.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-ink">{course.title}</h3>
                          <span className="rounded-sm border border-line px-2 py-0.5 text-xs font-medium text-muted">{course.code}</span>
                        </div>
                        <p className="mt-1 text-sm text-muted">{course.semester || course.term} {course.academic_year || ''} · Professor {summary?.professor_name || '—'}</p>
                        <p className="mt-1 text-sm text-muted">
                          {summary ? pluralise(summary.unread_count, 'unread announcement') : 'Loading announcements…'}
                          {course.is_empty_demo && <span className="ml-2 text-xs">Empty-course demonstration</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button variant="primary" onClick={() => openCourse(course)}>Open course</Button>
                        <Button onClick={() => leave(course)}>Leave</Button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          <section aria-labelledby="join-course-heading" className="grid gap-6 border-t border-line pt-5 lg:grid-cols-2">
            <div className="space-y-3">
              <h2 id="join-course-heading" className="text-base font-semibold text-ink">Join with an enrollment code</h2>
              <p className="text-sm text-muted">Ask the professor for the current code. Codes are checked securely by the database.</p>
              <form onSubmit={joinCourse} className="flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="enrollment-code">Enrollment code</label>
                <input id="enrollment-code" value={joinCode} onChange={(event) => setJoinCode(event.target.value)} required autoComplete="off" className="min-h-11 min-w-0 flex-1 rounded border border-line bg-white px-3 font-mono text-sm focus:border-navy" placeholder="Enter enrollment code" />
                <Button type="submit" variant="primary" isLoading={joinBusy} disabled={joinBusy}>{joinBusy ? 'Joining…' : 'Join course'}</Button>
              </form>
              {joinMessage && <Banner variant={joinMessage.variant} title={joinMessage.variant === 'success' ? 'Enrollment complete' : 'Enrollment not completed'}>{joinMessage.text}</Banner>}
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-semibold text-ink">Discover courses</h2>
              <p className="text-sm text-muted">Only courses whose professors allow discovery appear here. Enrollment still requires a code.</p>
              <form onSubmit={searchCourses} className="flex flex-col gap-2 sm:flex-row">
                <label className="sr-only" htmlFor="course-discovery-search">Search course name, subject code or professor</label>
                <input id="course-discovery-search" value={discoveryQuery} onChange={(event) => setDiscoveryQuery(event.target.value)} className="min-h-11 min-w-0 flex-1 rounded border border-line bg-white px-3 text-sm focus:border-navy" placeholder="Course name, code or professor" />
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
        message={`Archive ${archiveConfirm?.title || 'this course'}? Students will lose access to its content. The course and its files will not be deleted.`}
        confirmLabel="Archive course"
        isDanger
        isBusy={archiveBusy}
      />
    </div>
  )
}
