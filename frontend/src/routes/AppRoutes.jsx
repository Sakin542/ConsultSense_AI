import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import MainLayout from '../layouts/MainLayout'
import DashboardLayout from '../layouts/DashboardLayout'
import Home from '../pages/Home'
import Consultations from '../pages/Consultations'
import { Login, Register } from '../pages/Auth'
import NotFound from '../pages/NotFound'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import RoleBasedRoute from '../components/auth/RoleBasedRoute'

// Chart-heavy pages are split out so Recharts doesn't weigh down the landing page.
const ConsultationDetail = lazy(() => import('../pages/ConsultationDetail'))
const Dashboard = lazy(() => import('../pages/Dashboard'))
const DashboardHome = lazy(() => import('../pages/DashboardHome'))
const AdminDashboard = lazy(() => import('../pages/AdminDashboard'))
const dashboardPage = (name) => lazy(() => import('../pages/DashboardPages').then((m) => ({ default: m[name] })))
const MyFeedback = dashboardPage('MyFeedback')
const Notifications = dashboardPage('Notifications')
const Profile = dashboardPage('Profile')
const Settings = dashboardPage('Settings')
const AdminConsultations = lazy(() => import('../pages/admin/Consultations'))
const ConsultationEditor = lazy(() => import('../pages/admin/ConsultationEditor'))
const Insights = lazy(() => import('../pages/admin/Insights'))
const AdminComments = lazy(() => import('../pages/admin/Comments'))
const adminPage = (name) => lazy(() => import('../pages/admin/More').then((m) => ({ default: m[name] })))
const AdminQuestions = adminPage('AdminQuestions')
const AdminAlerts = adminPage('AdminAlerts')
const AdminModels = adminPage('AdminModels')
const AdminSystem = adminPage('AdminSystem')
const Transparency = lazy(() => import('../pages/Transparency'))
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'))
const ResetPassword = lazy(() => import('../pages/ResetPassword'))
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'))

function PageLoader() {
  return (
    <div className="grid place-items-center py-40">
      <Loader2 className="animate-spin" size={36} />
    </div>
  )
}

const lazyPage = (Page) => (
  <Suspense fallback={<PageLoader />}>
    <Page />
  </Suspense>
)

/*
 * Route guards only shape navigation. The Laravel API checks the session,
 * role and permissions on every request, so hiding a page is never the
 * security boundary.
 */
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
        <Route path="forgot-password" element={lazyPage(ForgotPassword)} />
        <Route path="reset-password" element={lazyPage(ResetPassword)} />
        <Route path="verify-email" element={lazyPage(VerifyEmail)} />
        <Route path="verify-email/:id/:hash" element={lazyPage(VerifyEmail)} />
        <Route path="profile" element={<Navigate to="/dashboard/profile" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Citizen area: any signed-in user. */}
      <Route
        path="dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={lazyPage(DashboardHome)} />
        <Route path="analytics" element={<RoleBasedRoute roles={['admin']}>{lazyPage(Dashboard)}</RoleBasedRoute>} />
        <Route path="feedback" element={lazyPage(MyFeedback)} />
        <Route path="notifications" element={lazyPage(Notifications)} />
        <Route path="profile" element={lazyPage(Profile)} />
        <Route path="settings" element={lazyPage(Settings)} />
        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Administration: admins only. */}
      <Route
        path="admin"
        element={
          <RoleBasedRoute roles={['admin']}>
            <DashboardLayout />
          </RoleBasedRoute>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={lazyPage(AdminDashboard)} />
        <Route path="consultations" element={lazyPage(AdminConsultations)} />
        <Route path="consultations/new" element={lazyPage(ConsultationEditor)} />
        <Route path="consultations/:id" element={lazyPage(ConsultationEditor)} />
        <Route path="consultations/:id/insights" element={lazyPage(Insights)} />
        <Route path="comments" element={lazyPage(AdminComments)} />
        <Route path="questions" element={lazyPage(AdminQuestions)} />
        <Route path="alerts" element={lazyPage(AdminAlerts)} />
        <Route path="models" element={lazyPage(AdminModels)} />
        <Route path="system" element={lazyPage(AdminSystem)} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
