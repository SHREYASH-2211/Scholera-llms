import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCourseEmail } from '../api/emailTemplates.js'

test('module notification names the teacher, course, and linked announcement safely', () => {
  const email = buildCourseEmail({
    event: 'module_published',
    course: { id: 'course-id', code: 'CS301', title: 'Database Systems' },
    teacherName: 'Dr <Taylor>',
    module: { id: 'module-id', week_number: 14, title: 'Security', description: 'Read <script>alert(1)</script>' },
    announcement: { title: 'Reading added', body: 'The PDF is ready.' },
    appUrl: 'https://scholera.example',
  })

  assert.equal(email.subject, 'New module: Week 14 · Security')
  assert.match(email.text, /Dr <Taylor> published a new module in Database Systems \(CS301\)/)
  assert.match(email.text, /The PDF is ready\./)
  assert.match(email.html, /Dr &lt;Taylor&gt;/)
  assert.match(email.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.doesNotMatch(email.html, /<script>/)
  assert.match(email.html, /https:\/\/scholera\.example\/modules\?course=course-id&amp;module=module-id/)
})

test('PDF notification includes its original filename and teacher attribution', () => {
  const email = buildCourseEmail({
    event: 'pdf_uploaded',
    course: { id: 'course-id', code: 'CS301', title: 'Database Systems' },
    teacherName: 'Professor Lee',
    module: { id: 'module-id', week_number: 14, title: 'Security' },
    material: { file_name: 'Week 14 reading.pdf' },
    appUrl: 'https://scholera.example',
  })

  assert.equal(email.subject, 'New PDF: Week 14 reading.pdf')
  assert.match(email.text, /Professor Lee uploaded a PDF/)
  assert.match(email.text, /Week 14 reading\.pdf/)
  assert.match(email.html, /Open module/)
})
