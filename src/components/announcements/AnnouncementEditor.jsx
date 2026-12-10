import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, CheckCircle2, Eye, Mail, Pencil, Save, Send, Trash2, Users } from 'lucide-react'
import Banner, { Spinner } from '../ui/Feedback'
import Button from '../ui/Button'
import { ConfirmDialog } from '../ui/Modal'
import { StatusBadge } from '../ui/Badges'
import { SelectField, TextArea, TextField } from '../ui/FormFields'
import AnnouncementPreview from './AnnouncementPreview'
import { useDemoMode } from '../../context/DemoModeContext'
import { deleteAnnouncement, saveAnnouncement } from '../../services/announcementService'
import { describeEmailDelivery, sendCourseEmailNotification } from '../../services/courseNotificationService'
import { describeError, formatDateTime } from '../../lib/format'

const timeFormatter = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/**
 * Publication states:
 *  confirming  -> confirmation dialog (explains the audience)
 *  publishing  -> loading indicator, buttons disabled (no duplicate submissions)
 *  success     -> success message with the publication timestamp
 *  failed      -> error message; the typed content is untouched and can be retried
 */
export default function AnnouncementEditor({ course, studentCountLabel, initialAnnouncement, publishedModules, onBack, onIdChange, onChanged, onDeleted, onDirtyChange }) {
  const { simulatePublishFailure } = useDemoMode()
  const [currentId, setCurrentId] = useState(initialAnnouncement?.id ?? null)
  const [title, setTitle] = useState(initialAnnouncement?.title ?? '')
  const [body, setBody] = useState(initialAnnouncement?.body ?? '')
  const [moduleId, setModuleId] = useState(initialAnnouncement?.module_id ?? '')
  const [isPublished, setIsPublished] = useState(initialAnnouncement?.status === 'published')
  const [publishedAt, setPublishedAt] = useState(initialAnnouncement?.published_at ?? null)
  const [justPublished, setJustPublished] = useState(false)
  const [emailState, setEmailState] = useState('idle')
  const [emailResult, setEmailResult] = useState(null)
  const [emailError, setEmailError] = useState('')
  const [emailEvent, setEmailEvent] = useState(null)

  const [mode, setMode] = useState('edit')
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [formError, setFormError] = useState('')
  const [publishPhase, setPublishPhase] = useState('idle') // idle | confirming | publishing | failed
  const [publishError, setPublishError] = useState('')
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [deleteState, setDeleteState] = useState({ isBusy: false, errorMessage: '' })

  const savedSnapshot = useRef({ title, body, moduleId })
  const isDirty = !isPublished && (title !== savedSnapshot.current.title || body !== savedSnapshot.current.body || moduleId !== savedSnapshot.current.moduleId)

  useEffect(() => {
    onDirtyChange(isDirty)
  }, [isDirty, onDirtyChange])

  const linkedModule = publishedModules.find((module) => module.id === moduleId) ?? null
  const isBusy = isSavingDraft || publishPhase === 'publishing'

  const validate = () => (!title.trim() || !body.trim() ? 'Add both a title and a message first.' : '')

  const persist = (publish) => saveAnnouncement({ id: currentId, courseId: course.id, title, body, moduleId, publish })

  const handleSaveDraft = async () => {
    if (isBusy) return
    const message = validate()
    setFormError(message)
    if (message) return
    setIsSavingDraft(true)
    setSaveMessage('')
    try {
      const saved = await persist(false)
      setCurrentId(saved.id)
      savedSnapshot.current = { title, body, moduleId }
      onIdChange(saved.id)
      await onChanged()
      setSaveMessage(`Draft saved at ${timeFormatter.format(new Date())}.`)
    } catch (error) {
      setFormError(`The draft could not be saved. ${describeError(error)} Your text is still here; try again.`)
    } finally {
      setIsSavingDraft(false)
    }
  }

  const handleRequestPublish = () => {
    if (isBusy) return
    const message = validate()
    setFormError(message)
    if (message) return
    setPublishError('')
    setSaveMessage('')
    setPublishPhase('confirming')
  }

  const handleConfirmPublish = async () => {
    if (publishPhase === 'publishing') return
    setPublishPhase('publishing')
    setPublishError('')
    let saved
    try {
      if (simulatePublishFailure) {
        throw new Error('Simulated publishing failure (demonstration mode). Nothing was sent to Supabase.')
      }
      saved = await persist(true)
    } catch (error) {
      setPublishError(describeError(error))
      setPublishPhase('failed')
      return
    }

    setCurrentId(saved.id)
    onIdChange(saved.id)
    setIsPublished(true)
    setPublishedAt(saved.published_at)
    setJustPublished(true)
    setMode('edit')
    setEmailState('sending')
    const notification = { event: 'announcement_published', announcementId: saved.id }
    setEmailEvent(notification)
    try {
      const result = await sendCourseEmailNotification(notification)
      setEmailResult(result)
      setEmailState(result.failedCount > 0 || result.sendingCount > 0 ? 'failed' : result.sentCount > 0 ? 'sent' : 'none')
      setEmailError(result.failedCount > 0 || result.sendingCount > 0 ? describeEmailDelivery(result) : '')
    } catch (error) {
      setEmailState('failed')
      setEmailError(describeError(error))
    } finally {
      setPublishPhase('idle')
      await onChanged()
    }
  }

  const handleRetryEmail = async () => {
    if (!emailEvent || emailState === 'sending') return
    setEmailState('sending')
    setEmailError('')
    try {
      const result = await sendCourseEmailNotification(emailEvent)
      setEmailResult(result)
      setEmailState(result.failedCount > 0 || result.sendingCount > 0 ? 'failed' : result.sentCount > 0 ? 'sent' : 'none')
      setEmailError(result.failedCount > 0 || result.sendingCount > 0 ? describeEmailDelivery(result) : '')
    } catch (error) {
      setEmailState('failed')
      setEmailError(describeError(error))
    }
  }

  const handleDelete = async () => {
    setDeleteState({ isBusy: true, errorMessage: '' })
    try {
      await deleteAnnouncement(currentId)
      await onChanged()
      onDeleted()
    } catch (error) {
      setDeleteState({ isBusy: false, errorMessage: describeError(error) })
    }
  }

  const heading = isPublished ? 'Published announcement' : currentId ? 'Edit draft' : 'New announcement'

  return (
    <section aria-label={heading} className="rounded border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" icon={ArrowLeft} onClick={onBack} className="lg:hidden">
            All
          </Button>
          <h2 className="text-base font-semibold text-ink">{heading}</h2>
          <StatusBadge status={isPublished ? 'published' : 'draft'} />
        </div>
        {currentId && (
          <Button size="sm" variant="danger" icon={Trash2} onClick={() => setIsDeleteOpen(true)} disabled={isBusy}>
            Delete
          </Button>
        )}
      </div>

      <div className="space-y-4 p-4">
        {!isPublished && (
          <div className="flex items-start gap-2.5 rounded border border-line bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-muted">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
            <div>
              <p className="font-semibold text-ink">Delivery audience · {course.code}</p>
              <p>
                When published, this announcement appears on the student Announcements page and emails {studentCountLabel}.
              </p>
            </div>
          </div>
        )}

        {isPublished && !justPublished && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-line bg-surface px-3.5 py-2.5 text-xs text-muted">
            <span className="flex items-center gap-1.5 font-medium text-ink">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              Published on {formatDateTime(publishedAt)}
            </span>
            <span>Visible to all enrolled students in {course.code}</span>
          </div>
        )}

        {justPublished && (
          <Banner
            variant={emailState === 'failed' || emailState === 'none' ? 'warning' : 'success'}
            title={
              emailState === 'sending'
                ? 'Announcement published; sending emails…'
                : emailState === 'failed'
                  ? 'Announcement published; some emails need attention'
                  : emailState === 'none'
                    ? 'Announcement published; no student emails sent'
                    : 'Announcement published and emails delivered'
            }
            action={emailState === 'failed' && (
              <Button size="sm" onClick={handleRetryEmail} isLoading={emailState === 'sending'}>
                Retry failed emails
              </Button>
            )}
          >
            <p>
              Published on {formatDateTime(publishedAt)} to {course.code}. It now appears on the Announcements page for enrolled students.
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium">
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {emailState === 'sending'
                ? `Dispatching notification emails to ${studentCountLabel}…`
                : emailState === 'failed'
                  ? emailError
                  : emailState === 'none'
                    ? emailResult ? describeEmailDelivery(emailResult) : emailError
                    : emailResult ? describeEmailDelivery(emailResult) : 'Email delivery is ready.'}
            </p>
          </Banner>
        )}
        {publishError && publishPhase === 'idle' && !isPublished && (
          <Banner variant="error" title="Publishing failed" action={<Button size="sm" onClick={handleRequestPublish}>Retry publishing</Button>}>
            {publishError} Your title and message are unchanged.
          </Banner>
        )}
        {formError && <Banner variant="error">{formError}</Banner>}

        {isPublished ? (
          <AnnouncementPreview courseCode={course.code} title={title} body={body} publishedAt={publishedAt} linkedModule={linkedModule ?? null} />
        ) : mode === 'preview' ? (
          <div className="space-y-2">
            <Banner variant="info">Preview only. This is how students will see the announcement. Nothing has been published.</Banner>
            <AnnouncementPreview courseCode={course.code} title={title} body={body} publishedAt={null} linkedModule={linkedModule} />
          </div>
        ) : (
          <div className="space-y-4">
            <TextField label="Title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} disabled={isBusy} />
            <TextArea label="Message" value={body} onChange={(event) => setBody(event.target.value)} rows={8} maxLength={5000} disabled={isBusy} hint={`${body.length} of 5000 characters`} />
            <SelectField label="Link to a module (optional)" value={moduleId} onChange={(event) => setModuleId(event.target.value)} disabled={isBusy} hint="Only published modules can be linked. Students get a direct link to the module.">
              <option value="">No linked module</option>
              {[...publishedModules]
                .sort((a, b) => b.week_number - a.week_number)
                .map((module) => (
                  <option key={module.id} value={module.id}>
                    Week {module.week_number}: {module.title}
                  </option>
                ))}
            </SelectField>
          </div>
        )}

        {saveMessage && <p role="status" className="text-sm font-medium text-success">{saveMessage}</p>}
      </div>

      {!isPublished && (
        <div className="flex flex-col gap-2 border-t border-line bg-surface px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Button icon={Save} onClick={handleSaveDraft} isLoading={isSavingDraft} disabled={publishPhase === 'publishing'}>
            Save draft
          </Button>
          <Button icon={mode === 'edit' ? Eye : Pencil} onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')} disabled={isBusy}>
            {mode === 'edit' ? 'Preview' : 'Back to editing'}
          </Button>
          <Button variant="primary" icon={Send} onClick={handleRequestPublish} disabled={isBusy} className="sm:ml-auto">
            Publish…
          </Button>
        </div>
      )}

      <ConfirmDialog
        isOpen={publishPhase !== 'idle'}
        onClose={() => setPublishPhase('idle')}
        onConfirm={handleConfirmPublish}
        title={publishPhase === 'publishing' ? 'Publishing announcement…' : 'Publish this announcement?'}
        confirmLabel={publishPhase === 'failed' ? 'Try again' : 'Publish announcement'}
        isBusy={publishPhase === 'publishing'}
        errorMessage={publishPhase === 'failed' ? `Publishing failed. ${publishError} Your announcement was not changed, so you can try again.` : ''}
        message={`“${title.trim()}” will be published to ${course.code}. It is intended for the course's ${studentCountLabel}.`}
      >
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
          <li>It appears on the Announcements page for students in this course.</li>
          {linkedModule && <li>It links to Week {linkedModule.week_number}: {linkedModule.title}.</li>}
          <li>An email will be sent to the enrolled students’ addresses on their Scholera accounts.</li>
        </ul>
        {publishPhase === 'publishing' && (
          <div className="mt-3 rounded border border-navy-200 bg-navy-50 p-3">
            <Spinner label="Step 1 of 2: Publishing announcement and preparing student emails…" />
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => {
          setIsDeleteOpen(false)
          setDeleteState({ isBusy: false, errorMessage: '' })
        }}
        onConfirm={handleDelete}
        title="Delete this announcement?"
        confirmLabel="Delete announcement"
        isDanger
        isBusy={deleteState.isBusy}
        errorMessage={deleteState.errorMessage}
        message={isPublished ? 'This announcement will be removed for all students, including their read status. This cannot be undone.' : 'This draft will be permanently deleted. This cannot be undone.'}
      />
    </section>
  )
}
