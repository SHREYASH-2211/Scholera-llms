import { useState } from 'react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Banner from '../ui/Feedback'
import { TextArea, TextField } from '../ui/FormFields'
import { describeError } from '../../lib/format'

/** Create (module = null) or edit a module. The dialog stays open with an error if saving fails. */
export default function ModuleFormDialog({ module, defaultWeek, onClose, onSubmit }) {
  const isEditing = Boolean(module)
  const [title, setTitle] = useState(module?.title ?? '')
  const [description, setDescription] = useState(module?.description ?? '')
  const [weekNumber, setWeekNumber] = useState(String(module?.week_number ?? defaultWeek))
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [titleError, setTitleError] = useState('')
  const [weekError, setWeekError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSaving) return
    const parsedWeek = Number(weekNumber)
    const nextTitleError = title.trim() ? '' : 'Enter a module name.'
    const nextWeekError = Number.isInteger(parsedWeek) && parsedWeek >= 1 && parsedWeek <= 52 ? '' : 'Enter a week number from 1 to 52.'
    setTitleError(nextTitleError)
    setWeekError(nextWeekError)
    if (nextTitleError || nextWeekError) return

    setIsSaving(true)
    setErrorMessage('')
    try {
      await onSubmit({ title, description, weekNumber: parsedWeek })
      onClose()
    } catch (error) {
      setErrorMessage(describeError(error))
      setIsSaving(false)
    }
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      isBusy={isSaving}
      title={isEditing ? 'Edit module' : 'New module'}
      footer={
        <>
          <Button onClick={onClose} disabled={isSaving}>Cancel</Button>
          <Button type="submit" form="module-form" variant="primary" isLoading={isSaving}>
            {isEditing ? 'Save changes' : 'Create module'}
          </Button>
        </>
      }
    >
      <form id="module-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMessage && <Banner variant="error" title="Could not save the module">{errorMessage}</Banner>}
        <TextField label="Module name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} error={titleError} required data-autofocus />
        <TextField label="Week number" type="number" inputMode="numeric" min={1} max={52} value={weekNumber} onChange={(event) => setWeekNumber(event.target.value)} error={weekError} hint="Modules are ordered by week." className="max-w-[10rem]" required />
        <TextArea label="Description (optional)" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} rows={3} hint="One or two sentences students will see under the module name." />
        {!isEditing && <p className="text-xs text-muted">New modules start as drafts. Students cannot see a module until you publish it.</p>}
      </form>
    </Modal>
  )
}
