import { useAuth } from '../../context/AuthContext'
import Forbidden from '../../pages/Forbidden'
import ProtectedRoute from './ProtectedRoute'

/**
 * Signed-in users whose role is in `roles` see the page; everyone else
 * signed in sees a 403 page. Guests are sent to login first.
 */
export default function RoleBasedRoute({ roles, children }) {
  return (
    <ProtectedRoute>
      <RoleGate roles={roles}>{children}</RoleGate>
    </ProtectedRoute>
  )
}

function RoleGate({ roles, children }) {
  const { role } = useAuth()
  return roles.includes(role) ? children : <Forbidden />
}
