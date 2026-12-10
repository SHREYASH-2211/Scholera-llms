import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCourse } from '../context/CourseContext'
import ProfessorAnnouncementsView from '../components/announcements/ProfessorAnnouncementsView'
import StudentAnnouncementsView from '../components/announcements/StudentAnnouncementsView'

export default function AnnouncementsPage() {
  const { isProfessor } = useAuth()
  const { course } = useCourse()
  if (!course) return <Navigate to="/courses" replace />
  return isProfessor ? <ProfessorAnnouncementsView key={course.id} /> : <StudentAnnouncementsView key={course.id} />
}
