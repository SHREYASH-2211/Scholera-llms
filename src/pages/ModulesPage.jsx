import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCourse } from '../context/CourseContext'
import ProfessorModulesView from '../components/modules/ProfessorModulesView'
import StudentModulesView from '../components/modules/StudentModulesView'

// The view is chosen from the role stored in the database, never from a client-side selector.
export default function ModulesPage() {
  const { isProfessor } = useAuth()
  const { course } = useCourse()
  if (!course) return <Navigate to="/courses" replace />
  return isProfessor ? <ProfessorModulesView key={course.id} /> : <StudentModulesView key={course.id} />
}
