import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

export default function ProtectedRoute({ children }) {
  const { token } = useAuth()
  const location = useLocation()

  if (!token) {
    // remember where the user was going so LoginPage can send them back after login
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}
