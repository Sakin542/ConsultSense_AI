import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard, MessageSquareText, FileText, Bell, User, Settings, Search, ChevronDown, Menu, X,
  LogOut, Globe, ShieldCheck, BarChart3, MailWarning, Loader2, Landmark, MessagesSquare, CircleHelp, Siren, BrainCircuit, ServerCog,
} from 'lucide-react'
import Logo from '../components/layout/Logo'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks'
import { accountService } from '../services'
import { authService } from '../services/authService'
import { errorMessage } from '../api/client'

// Shown only to admins; the API refuses these routes to everyone else anyway.
const NAV_ADMIN = [
  { to: '/admin/dashboard', label: 'Admin Dashboard', icon: ShieldCheck },
  { to: '/admin/consultations', label: 'Consultations', icon: Landmark },
  { to: '/admin/comments', label: 'Comments', icon: MessagesSquare },
  { to: '/admin/questions', label: 'Questions & Ideas', icon: CircleHelp },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/alerts', label: 'Alerts', icon: Siren },
  { to: '/admin/models', label: 'AI Models', icon: BrainCircuit },
  { to: '/admin/system', label: 'System & Audit', icon: ServerCog },
]

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/dashboard/feedback', label: 'My Feedback', icon: MessageSquareText },
  { to: '/consultations', label: 'Consultations', icon: FileText },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell, badge: true },
]
const NAV_ACCOUNT = [
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings },
]

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?'

function NavItem({ item, unread }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `relative flex items-center gap-3.5 rounded-xl px-4 py-3 text-[15px] font-medium transition-colors ${
          isActive ? 'text-white' : 'text-white/75 hover:bg-white/8 hover:text-white'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="dash-nav"
              className="absolute inset-0 rounded-xl bg-[#2f5bd3] shadow-lift"
              transition={{ type: 'spring', stiffness: 400, damping: 34 }}
            />
          )}
          <Icon size={21} strokeWidth={1.9} className="relative" />
          <span className="relative">{item.label}</span>
          {item.badge && unread > 0 && (
            <span className="relative ml-auto grid size-5 place-items-center rounded-full bg-rose text-[11px] font-bold text-white">
              {unread}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

function VerifyEmailBanner() {
  const [state, setState] = useState({ loading: false, text: '', error: false })

  const resend = async () => {
    setState({ loading: true, text: '', error: false })
    try {
      setState({ loading: false, text: await authService.resendVerification(), error: false })
    } catch (err) {
      setState({ loading: false, text: errorMessage(err), error: true })
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-[#f3d9a4] bg-tint-amber px-4 py-2.5 text-sm text-mix-text sm:px-6" role="status">
      <MailWarning size={18} className="shrink-0" />
      <span className="flex-1">
        {state.text || 'Please verify your email address to take part in consultations. Check your inbox for the link.'}
      </span>
      {!state.text || state.error ? (
        <button onClick={resend} disabled={state.loading} className="flex items-center gap-1.5 font-semibold underline">
          {state.loading && <Loader2 size={14} className="animate-spin" />} Resend email
        </button>
      ) : null}
    </div>
  )
}

function Sidebar({ unread }) {
  const { isAdmin } = useAuth()
  return (
    <div className="flex h-full flex-col overflow-x-hidden overflow-y-auto bg-[#141f2e] px-4 pt-6 text-white">
      <div className="px-2">
        <Logo />
      </div>
      <nav className="mt-7 space-y-1.5" aria-label="Dashboard">
        {NAV.map((item) => <NavItem key={item.to} item={item} unread={unread} />)}
        {isAdmin && (
          <>
            <p className="px-4 pt-4 pb-1 text-[11px] font-semibold tracking-wider text-white/45 uppercase">Administration</p>
            {NAV_ADMIN.map((item) => <NavItem key={item.to} item={item} />)}
          </>
        )}
        <div className="my-4 border-t border-white/10" />
        {NAV_ACCOUNT.map((item) => <NavItem key={item.to} item={item} />)}
      </nav>

      {/* Fills the space left under the menu, trimming from the top on short screens, so the sidebar never scrolls. */}
      <div className="relative -mx-4 mt-6 min-h-0 flex-1">
        <img
          src="/images/dashboard/sidebar-city.png"
          alt="Better communities through your voice"
          className="absolute inset-0 size-full object-cover object-bottom"
        />
      </div>
    </div>
  )
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-cream"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="grid size-10 place-items-center rounded-full bg-tint-blue font-display text-sm font-bold text-blue">
          {initials(user?.name)}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block max-w-36 truncate text-sm font-semibold capitalize">{user?.name}</span>
          <span className="block text-xs text-muted">{user?.role_label ?? user?.role}</span>
        </span>
        <ChevronDown size={16} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="card absolute right-0 z-50 mt-2 w-52 p-1.5"
          >
            {[
              [User, 'Profile', '/dashboard/profile'],
              [Settings, 'Settings', '/dashboard/settings'],
              [Globe, 'Back to website', '/'],
            ].map(([Icon, label, to]) => (
              <Link key={to} to={to} role="menuitem" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-cream">
                <Icon size={16} /> {label}
              </Link>
            ))}
            <button
              role="menuitem"
              onClick={onLogout}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neg hover:bg-tint-red"
            >
              <LogOut size={16} /> Log out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Loaded once here and shared with every dashboard page through the outlet context.
  const dash = useAsync(() => accountService.dashboard(), [])
  const outlet = useOutlet(dash)
  const [drawer, setDrawer] = useState(false)
  const [q, setQ] = useState('')
  const unread = dash.data?.unread ?? 0

  useEffect(() => {
    setDrawer(false)
    window.scrollTo(0, 0)
  }, [location.pathname])

  const search = (e) => {
    e.preventDefault()
    const term = q.trim()
    navigate(term ? `/consultations?q=${encodeURIComponent(term)}` : '/consultations')
  }

  const handleLogout = async () => {
    await logout(() => navigate('/', { replace: true }))
  }

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <Sidebar unread={unread} />
      </aside>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            >
              <Sidebar unread={unread} />
              <button
                onClick={() => setDrawer(false)}
                className="absolute top-5 right-3 grid size-9 place-items-center rounded-lg text-white/80 hover:bg-white/10"
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur-md">
        <div className="flex h-18 items-center gap-3 px-4 sm:px-6">
          <button
            onClick={() => setDrawer(true)}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <form onSubmit={search} className="relative max-w-md flex-1" role="search">
            <Search size={17} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search consultations, topics, or keywords…"
              aria-label="Search consultations"
              className="input rounded-full bg-cream pl-11"
            />
          </form>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <Link
              to="/dashboard/notifications"
              className="relative grid size-10 place-items-center rounded-full hover:bg-cream"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
            >
              <Bell size={20} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 grid size-4.5 place-items-center rounded-full bg-rose text-[10px] font-bold text-white">
                  {unread}
                </span>
              )}
            </Link>
            <UserMenu user={user} onLogout={handleLogout} />
          </div>
        </div>
      </header>

      {user && !user.email_verified && <VerifyEmailBanner />}

      <AnimatePresence mode="wait">
        <motion.main
          key={location.pathname}
          className="px-4 py-6 sm:px-6 lg:py-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          {outlet}
        </motion.main>
      </AnimatePresence>
    </div>
  )
}
