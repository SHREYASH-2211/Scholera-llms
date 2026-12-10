import { createContext, useContext, useMemo, useState } from 'react'

const DemoModeContext = createContext(null)

/**
 * Demonstration switches. They only change client behaviour: simulated failures throw
 * before any request is sent, so cloud data can never be corrupted by them.
 * State is intentionally in memory only and resets on reload.
 */
export function DemoModeProvider({ children }) {
  const [simulateUploadFailure, setSimulateUploadFailure] = useState(false)
  const [simulatePublishFailure, setSimulatePublishFailure] = useState(false)
  const [simulateConnectionFailure, setSimulateConnectionFailure] = useState(false)

  const value = useMemo(
    () => ({
      simulateUploadFailure,
      simulatePublishFailure,
      simulateConnectionFailure,
      setSimulateUploadFailure,
      setSimulatePublishFailure,
      setSimulateConnectionFailure,
      isAnySimulationActive: simulateUploadFailure || simulatePublishFailure || simulateConnectionFailure,
    }),
    [simulateUploadFailure, simulatePublishFailure, simulateConnectionFailure],
  )

  return <DemoModeContext.Provider value={value}>{children}</DemoModeContext.Provider>
}

export function useDemoMode() {
  const context = useContext(DemoModeContext)
  if (!context) throw new Error('useDemoMode must be used inside DemoModeProvider')
  return context
}
