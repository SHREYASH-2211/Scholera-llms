import { Users } from 'lucide-react'
import { useCourse } from '../../context/CourseContext'
import { SelectField } from '../ui/FormFields'
import { pluralise } from '../../lib/format'

export default function CourseInfo() {
  const { course, courses, accountCounts, selectCourse } = useCourse()
  if (!course) return null

  return (
    <section aria-label="Course information" className="space-y-3">
      {courses.length > 1 && (
        <SelectField label="Course" value={course.id} onChange={(event) => selectCourse(event.target.value)}>
          {courses.map((option) => (
            <option key={option.id} value={option.id}>
              {option.code} {option.is_empty_demo ? '(empty demo)' : ''}
            </option>
          ))}
        </SelectField>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">{course.code}</p>
        <p className="text-sm font-semibold leading-snug text-ink">{course.title}</p>
        <p className="mt-0.5 text-xs text-muted">
          {course.term} · Week {course.current_week} of {course.total_weeks}
        </p>
      </div>
      {accountCounts && (
        <div className="rounded border border-line bg-white p-2.5 text-xs leading-relaxed text-muted">
          <p className="flex items-center gap-1.5 font-medium text-ink">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {course.demo_enrollment_count > 0
              ? `Simulated class size: ${course.demo_enrollment_count}`
              : `${pluralise(accountCounts.student_accounts, 'student')} enrolled`}
          </p>
          {course.demo_enrollment_count > 0 && <p>Assignment demonstration figure, not actual enrollment.</p>}
          <p className="mt-1">
            Actual enrollment: {pluralise(accountCounts.student_accounts, 'student')}. Course staff: {pluralise(accountCounts.professor_accounts, 'professor')}.
          </p>
        </div>
      )}
    </section>
  )
}
