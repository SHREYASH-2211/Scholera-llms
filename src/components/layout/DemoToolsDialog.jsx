import Modal from '../ui/Modal'
import Button from '../ui/Button'
import Banner from '../ui/Feedback'
import { Checkbox } from '../ui/FormFields'
import { useDemoMode } from '../../context/DemoModeContext'
import { useAuth } from '../../context/AuthContext'

export default function DemoToolsDialog({ isOpen, onClose }) {
  const { isProfessor } = useAuth()
  const demo = useDemoMode()

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Demonstration mode" footer={<Button variant="primary" onClick={onClose}>Done</Button>}>
      <Banner variant="info" title="Simulated failures only">
        These switches make the app behave as if a request failed, so reviewers can see the error and retry states. A simulated failure is raised before any request is sent, so no data or file in Supabase is changed. Switches reset when the page reloads.
      </Banner>
      <div className="mt-4 space-y-4">
        {isProfessor && (
          <>
            <Checkbox
              label="Simulate upload failures"
              description="Every file upload fails part-way. Use Retry in the upload list to see the retry state; switch this off and retry to upload for real."
              checked={demo.simulateUploadFailure}
              onChange={(event) => demo.setSimulateUploadFailure(event.target.checked)}
            />
            <Checkbox
              label="Simulate publishing failures"
              description="Publishing an announcement or a module fails. Your typed content is kept so you can retry."
              checked={demo.simulatePublishFailure}
              onChange={(event) => demo.setSimulatePublishFailure(event.target.checked)}
            />
          </>
        )}
        <Checkbox
          label="Simulate database connection failure"
          description="Course content fails to load and the connection error state is shown with a retry button."
          checked={demo.simulateConnectionFailure}
          onChange={(event) => demo.setSimulateConnectionFailure(event.target.checked)}
        />
      </div>
    </Modal>
  )
}
