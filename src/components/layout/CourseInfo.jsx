import { Users } from 'lucide-react'
import { useCourse } from '../../context/CourseContext'
import { SelectField } from '../ui/FormFields'
import { pluralise } from '../../lib/format'

export default function CourseInfo() {
  const { course, courses, accountCounts, selectCourse } = useCourse()
  if (!course) return null

  const totalWeeks = Math.max(1, Number(course.total_weeks) || 15)
  const currentWeek = Math.min(totalWeeks, Math.max(1, Number(course.current_week) || 1))
  const weekPercent = Math.round((currentWeek / totalWeeks) * 100)

  return (
    <section aria-label="Course information" className="space-y-3">
      {courses.length > 1 && (
        <SelectField label="Active course" value={course.id} onChange={(event) => selectCourse(event.target.value)}>
          {courses.map((option) => (
            <option key={option.id} value={option.id}>
              {option.code} — {option.title}
              {option.is_empty_demo ? ' (empty demo)' : ''}
              {option.archived_at ? ' (archived)' : ''}
            </option>
          ))}
        </SelectField>
      )}
      <div className="rounded border border-line bg-surface p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center rounded-sm bg-navy px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
              {course.code}
            </span>
            {course.archived_at && (
              <span className="inline-flex items-center rounded-sm border border-warning bg-warning-bg px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning">
                Archived
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-muted">{course.term}</span>
        </div>
        <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">{course.title}</p>

        <div className="mt-2.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-muted">
            <span>Semester progress</span>
            <span className="tabular-nums text-ink">Week {currentWeek} of {totalWeeks}</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-navy-100" aria-hidden="true">
            <div className="h-full bg-navy" style={{ width: `${weekPercent}%` }} />
          </div>
        </div>

        {accountCounts && (
          <div className="mt-2.5 border-t border-line pt-2 text-xs leading-relaxed text-muted">
            <p className="flex items-center gap-1.5 font-medium text-ink">
              <Users className="h-3.5 w-3.5 shrink-0 text-navy" aria-hidden="true" />
              {pluralise(accountCounts.student_accounts, 'student')} enrolled
            </p>
            <p className="mt-0.5 text-[11px]">
              Course staff: {pluralise(accountCounts.professor_accounts, 'professor')}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
