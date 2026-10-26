import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import MainLayout from '../layouts/MainLayout'
import DashboardLayout from '../layouts/DashboardLayout'
import Home from '../pages/Home'
import Consultations from '../pages/Consultations'
import { Login, Register } from '../pages/Auth'
import NotFound from '../pages/NotFound'
import { useAuth } from '../context/AuthContext'

// Chart-heavy pages are split out so Recharts doesn't weigh down the landing page.
const ConsultationDetail = lazy(() => import('../pages/ConsultationDetail'))
const Dashboard = lazy(() => import('../pages/Dashboard'))
const DashboardHome = lazy(() => import('../pages/DashboardHome'))
const dashboardPage = (name) => lazy(() => import('../pages/DashboardPages').then((m) => ({ default: m[name] })))
const MyFeedback = dashboardPage('MyFeedback')
const Notifications = dashboardPage('Notifications')
const Profile = dashboardPage('Profile')
const Settings = dashboardPage('Settings')
const Transparency = lazy(() => import('../pages/Transparency'))

function PageLoader() {
  return (
    <div className="grid place-items-center py-40">
      <Loader2 className="animate-spin" size={36} />
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}

const lazyPage = (Page) => (
  <Suspense fallback={<PageLoader />}>
    <Page />
  </Suspense>
)

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        {/* About now lives on the home page; keep old links working. */}
        <Route path="about" element={<Navigate to="/#about" replace />} />
        <Route path="consultations" element={<Consultations />} />
        <Route path="consultations/:id" element={lazyPage(ConsultationDetail)} />
        <Route path="transparency" element={lazyPage(Transparency)} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route
        path="dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={lazyPage(DashboardHome)} />
        <Route path="analytics" element={lazyPage(Dashboard)} />
        <Route path="feedback" element={lazyPage(MyFeedback)} />
        <Route path="notifications" element={lazyPage(Notifications)} />
        <Route path="profile" element={lazyPage(Profile)} />
        <Route path="settings" element={lazyPage(Settings)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
