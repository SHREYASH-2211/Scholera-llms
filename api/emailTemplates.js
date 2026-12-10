function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function paragraph(value) {
  return escapeHtml(value).replaceAll('\n', '<br>')
}

export function buildCourseEmail({ event, course, teacherName, module, material, announcement, appUrl }) {
  let subject
  let heading
  let details
  let textDetails
  let link
  let linkLabel

  if (event === 'module_published') {
    subject = `New module: Week ${module.week_number} · ${module.title}`
    heading = `Week ${module.week_number} is now available`
    details = [
      `<p><strong>${escapeHtml(teacherName)}</strong> published a new module in ${escapeHtml(course.title)} (${escapeHtml(course.code)}).</p>`,
      `<p><strong>${escapeHtml(module.title)}</strong></p>`,
      module.description ? `<p>${paragraph(module.description)}</p>` : '',
      announcement
        ? `<p><strong>${escapeHtml(announcement.title)}</strong></p><p>${paragraph(announcement.body)}</p>`
        : '',
    ].join('')
    textDetails = [
      `${teacherName} published a new module in ${course.title} (${course.code}).`,
      module.title,
      module.description,
      announcement ? `${announcement.title}\n${announcement.body}` : '',
    ].filter(Boolean).join('\n\n')
    link = `${appUrl}/modules?course=${encodeURIComponent(course.id)}&module=${encodeURIComponent(module.id)}`
    linkLabel = 'Open module'
  } else if (event === 'pdf_uploaded') {
    subject = `New PDF: ${material.file_name}`
    heading = 'New course material is available'
    details = [
      `<p><strong>${escapeHtml(teacherName)}</strong> uploaded a PDF to Week ${module.week_number} in ${escapeHtml(course.title)} (${escapeHtml(course.code)}).</p>`,
      `<p><strong>${escapeHtml(material.file_name)}</strong></p>`,
      `<p>Module: ${escapeHtml(module.title)}</p>`,
    ].join('')
    textDetails = `${teacherName} uploaded a PDF to Week ${module.week_number} in ${course.title} (${course.code}).\n\n${material.file_name}\nModule: ${module.title}`
    link = `${appUrl}/modules?course=${encodeURIComponent(course.id)}&module=${encodeURIComponent(module.id)}`
    linkLabel = 'Open module'
  } else {
    subject = `Course announcement: ${announcement.title}`
    heading = announcement.title
    details = [
      `<p><strong>${escapeHtml(teacherName)}</strong> posted an announcement in ${escapeHtml(course.title)} (${escapeHtml(course.code)}).</p>`,
      `<p>${paragraph(announcement.body)}</p>`,
    ].join('')
    textDetails = `${teacherName} posted an announcement in ${course.title} (${course.code}).\n\n${announcement.title}\n${announcement.body}`
    link = `${appUrl}/announcements?course=${encodeURIComponent(course.id)}`
    linkLabel = 'Read announcement'
  }

  const text = `${heading}\n\n${textDetails}\n\n${linkLabel}: ${link}`
  const html = `<!doctype html><html><body style="margin:0;background:#f5f6f8;font-family:Arial,sans-serif;color:#17212b"><main style="max-width:600px;margin:24px auto;padding:24px;background:#fff;border:1px solid #d8dde3"><p style="font-size:12px;color:#52606d">${escapeHtml(course.code)} · Scholera</p><h1 style="font-size:22px">${escapeHtml(heading)}</h1>${details}<p style="margin-top:24px"><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 16px;background:#173b57;color:#fff;text-decoration:none">${escapeHtml(linkLabel)}</a></p><p style="margin-top:28px;font-size:12px;color:#52606d">You received this because you are enrolled in ${escapeHtml(course.code)}. Manage course notifications in Scholera.</p></main></body></html>`

  return {
    subject: subject.replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, 200),
    text,
    html,
  }
}
