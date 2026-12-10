import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { useDemoMode } from './DemoModeContext'
import { fetchAccountCounts, fetchCourses } from '../services/courseService'
import { fetchModules } from '../services/moduleService'
import { fetchMaterials } from '../services/materialService'
import { fetchAnnouncements, fetchReadAnnouncementIds } from '../services/announcementService'
import { describeError, isMissingMultiCourseMigration } from '../lib/format'

const CourseContext = createContext(null)

export function CourseProvider({ children }) {
  const { profile, isStudent } = useAuth()
  const { simulateConnectionFailure } = useDemoMode()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedCourseId = searchParams.get('course')

  const [courses, setCourses] = useState([])
  const [selectedCourseId, setSelectedCourseId] = useState(null)
  const [modules, setModules] = useState([])
  const [materials, setMaterials] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [readAnnouncementIds, setReadAnnouncementIds] = useState(() => new Set())
  const [accountCounts, setAccountCounts] = useState(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('')
  const requestCounter = useRef(0)
  const selectedCourseIdRef = useRef(null)
  const statusRef = useRef('loading')

  const loadCourseContent = useCallback(
    async ({ silent = false } = {}) => {
      if (!profile) return
      const requestId = ++requestCounter.current
      if (!silent) {
        statusRef.current = 'loading'
        setStatus('loading')
      }
      try {
        if (simulateConnectionFailure) {
          throw new Error('Simulated database connection failure (demonstration mode). Nothing is wrong with your real connection.')
        }
        const loadedCourses = await fetchCourses()
        const activeCourseId = loadedCourses.some((course) => course.id === requestedCourseId)
          ? requestedCourseId
          : loadedCourses.some((course) => course.id === selectedCourseIdRef.current)
            ? selectedCourseIdRef.current
            : loadedCourses[0]?.id ?? null

        let nextModules = []
        let nextMaterials = []
        let nextAnnouncements = []
        let nextReadIds = []
        let nextCounts = null
        if (activeCourseId) {
          const results = await Promise.all([
            fetchModules(activeCourseId),
            fetchMaterials(activeCourseId),
            fetchAnnouncements(activeCourseId),
            fetchReadAnnouncementIds(profile.id),
            fetchAccountCounts(activeCourseId),
          ])
          ;[nextModules, nextMaterials, nextAnnouncements, nextReadIds, nextCounts] = results
        }
        if (requestId !== requestCounter.current) return // a newer request superseded this one

        setCourses(loadedCourses)
        selectedCourseIdRef.current = activeCourseId
        setSelectedCourseId(activeCourseId)
        setModules(nextModules)
        setMaterials(nextMaterials)
        setAnnouncements(nextAnnouncements)
        setReadAnnouncementIds(new Set(nextReadIds))
        setAccountCounts(nextCounts)
        setErrorMessage('')
        statusRef.current = 'ready'
        setStatus('ready')
      } catch (error) {
        if (requestId !== requestCounter.current) return
        // A failed background refresh must not replace a page that is already showing data.
        if (silent && statusRef.current === 'ready' && !simulateConnectionFailure) return
        setErrorMessage(
          isMissingMultiCourseMigration(error)
            ? 'The Supabase database needs the multi-course migration. Run supabase/multi_course.sql in the SQL Editor, then try again.'
            : describeError(error, 'Could not reach the database.'),
        )
        statusRef.current = 'error'
        setStatus('error')
      }
    },
    [profile, simulateConnectionFailure, requestedCourseId],
  )

  useEffect(() => {
    loadCourseContent()
  }, [loadCourseContent])

  const selectCourse = useCallback(
    (courseId) => {
      selectedCourseIdRef.current = courseId
      setSelectedCourseId(courseId)
      const nextParams = new URLSearchParams(searchParams)
      nextParams.delete('module')
      if (courseId) nextParams.set('course', courseId)
      else nextParams.delete('course')
      if (nextParams.toString() === searchParams.toString()) loadCourseContent()
      else setSearchParams(nextParams, { replace: true })
    },
    [loadCourseContent, searchParams, setSearchParams],
  )

  const course = courses.find((candidate) => candidate.id === selectedCourseId) ?? null

  const unreadAnnouncementCount = useMemo(
    () =>
      isStudent
        ? announcements.filter((announcement) => announcement.status === 'published' && !readAnnouncementIds.has(announcement.id)).length
        : 0,
    [announcements, readAnnouncementIds, isStudent],
  )

  const value = useMemo(
    () => ({
      courses,
      course,
      modules,
      materials,
      announcements,
      readAnnouncementIds,
      setReadAnnouncementIds,
      accountCounts,
      status,
      errorMessage,
      unreadAnnouncementCount,
      reload: loadCourseContent,
      selectCourse,
    }),
    [courses, course, modules, materials, announcements, readAnnouncementIds, accountCounts, status, errorMessage, unreadAnnouncementCount, loadCourseContent, selectCourse],
  )

  return <CourseContext.Provider value={value}>{children}</CourseContext.Provider>
}

export function useCourse() {
  const context = useContext(CourseContext)
  if (!context) throw new Error('useCourse must be used inside CourseProvider')
  return context
}
