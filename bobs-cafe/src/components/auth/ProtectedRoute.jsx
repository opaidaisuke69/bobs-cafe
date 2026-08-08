import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import LoadingScreen from '../ui/LoadingScreen'

export default function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />

  // Check localStorage directly as fallback (for immediate post-login navigation)
  const savedUser = user || (() => {
    try {
      const stored = localStorage.getItem('user')
      return stored ? JSON.parse(stored) : null
    } catch { return null }
  })()

  if (!savedUser) return <Navigate to="/login" replace />
  if (role && savedUser.role !== role) return <Navigate to="/login" replace />

  return children
}
