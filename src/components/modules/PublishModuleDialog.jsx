import { useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Banner from '../ui/Feedback'
import { Checkbox, TextArea, TextField } from '../ui/FormFields'
import { describeError, pluralise } from '../../lib/format'

/**
 * "Publish and announce": one optional checkbox lets the professor write the announcement
 * inside the publishing step. The database function publishes both in a single transaction.
 */
export default function PublishModuleDialog({ module, materialCount, studentCountLabel, onClose, onPublish }) {
  const [shouldAnnounce, setShouldAnnounce] = useState(false)
  const [title, setTitle] = useState(`New materials: Week ${module.week_number}, ${module.title}`)
  const [body, setBody] = useState(
    `The materials for Week ${module.week_number} (${module.title}) are now available on the Modules page${materialCount ? `: ${pluralise(materialCount, 'file')}` : ''}.`,
  )
  const [isPublishing, setIsPublishing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [fieldError, setFieldError] = useState('')

  const handlePublish = async () => {
    if (isPublishing) return
    if (shouldAnnounce && (!title.trim() || !body.trim())) {
      setFieldError('Add a title and a message, or untick the announcement option.')
      return
    }
    setFieldError('')
    setIsPublishing(true)
    setErrorMessage('')
    try {
      await onPublish({ announce: shouldAnnounce, title, body })
      onClose()
    } catch (error) {
      setErrorMessage(describeError(error))
      setIsPublishing(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      isBusy={isPublishing}
      title={`Publish Week ${module.week_number}: ${module.title}`}
      footer={
        <>
          <Button onClick={onClose} disabled={isPublishing}>Cancel</Button>
          <Button variant="primary" onClick={handlePublish} isLoading={isPublishing}>
            {isPublishing ? 'Publishing…' : shouldAnnounce ? 'Publish and announce' : 'Publish module'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded border border-line bg-surface p-3 text-sm leading-relaxed text-ink">
          <p className="font-semibold text-navy">Visibility and notification summary</p>
          <p className="mt-1">
            Publishing makes this module and its <span className="font-medium">{pluralise(materialCount, 'file')}</span> visible to enrolled students. An email notification will be sent to {studentCountLabel}.
          </p>
        </div>
        {materialCount === 0 && <Banner variant="warning">This module has no files yet. Students will see an empty module.</Banner>}
        {errorMessage && (
          <Banner variant="error" title="Publishing failed">
            {errorMessage} Nothing was changed. Your announcement text is kept below; press the button to try again.
          </Banner>
        )}
        <Checkbox label="Announce these materials to students" description="Also posts an announcement on the Announcements page, linked to this module." checked={shouldAnnounce} onChange={(event) => setShouldAnnounce(event.target.checked)} disabled={isPublishing} />
        {shouldAnnounce && (
          <div className="space-y-3 rounded border border-line bg-surface p-3">
            <TextField label="Announcement title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} disabled={isPublishing} />
            <TextArea label="Announcement message" value={body} onChange={(event) => setBody(event.target.value)} rows={4} maxLength={5000} disabled={isPublishing} error={fieldError} />
            <p className="text-xs text-muted">The module and the announcement are published together, or not at all. Students receive one email with the module and announcement details.</p>
          </div>
        )}
      </div>
    </Modal>
  )
}
