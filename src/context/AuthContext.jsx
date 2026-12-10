import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchProfile, getCurrentSession, signInWithEmailAndPassword, signOutCurrentUser, subscribeToAuthChanges } from '../services/authService'
import { describeError } from '../lib/format'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [profileError, setProfileError] = useState(null)

  useEffect(() => {
    let isActive = true
    getCurrentSession()
      .then((existingSession) => {
        if (isActive) setSession(existingSession)
      })
      .catch((error) => {
        if (isActive) setProfileError(describeError(error))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })
    // Only store the session in the callback; never call Supabase from inside it.
    const unsubscribe = subscribeToAuthChanges((nextSession) => setSession(nextSession))
    return () => {
      isActive = false
      unsubscribe()
    }
  }, [])

  const userId = session?.user?.id ?? null

  useEffect(() => {
    let isActive = true
    if (!userId) {
      setProfile(null)
      setProfileError(null)
      return undefined
    }
    setIsLoading(true)
    fetchProfile(userId)
      .then((loadedProfile) => {
        if (!isActive) return
        setProfile(loadedProfile)
        setProfileError(loadedProfile ? null : 'This account is not authorised for Scholera.')
      })
      .catch((error) => {
        if (isActive) setProfileError(describeError(error))
      })
      .finally(() => {
        if (isActive) setIsLoading(false)
      })
    return () => {
      isActive = false
    }
  }, [userId])

  const signIn = useCallback(async (email, password) => {
    await signInWithEmailAndPassword(email, password)
  }, [])

  const signOut = useCallback(async () => {
    await signOutCurrentUser()
    setProfile(null)
  }, [])

  const value = useMemo(
    () => ({
      session,
      profile,
      role: profile?.role ?? null,
      isProfessor: profile?.role === 'professor',
      isStudent: profile?.role === 'student',
      isLoading,
      profileError,
      signIn,
      signOut,
    }),
    [session, profile, isLoading, profileError, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
