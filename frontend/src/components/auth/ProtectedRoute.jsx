import { Navigate, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

export function AuthLoader() {
  return (
    <div className="grid min-h-[50vh] place-items-center" role="status" aria-label="Checking your session">
      <Loader2 className="animate-spin" size={36} />
    </div>
  )
}

/**
 * Renders children only for signed-in users. While the session check is
 * running it shows a spinner instead of redirecting too early.
 * This only improves navigation: the API enforces access on every request.
 */
export default function ProtectedRoute({ children }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <AuthLoader />
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return children
}
