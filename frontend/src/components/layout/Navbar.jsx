import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X, LogOut, User, ArrowRight, LayoutDashboard, ShieldCheck } from 'lucide-react'
import { homeFor, useAuth } from '../../context/AuthContext'
import Marquee from './Marquee'
import Logo from './Logo'

export { Logo }

const LINKS = [
  // The logo already links home, so "Home" is dropped on mid-size screens to make room.
  { to: '/', label: 'Home', wideOnly: true },
  // In-page anchors on Home are plain Links, so they never light up alongside "Home".
  { to: '/#about', label: 'About', anchor: true },
  { to: '/consultations', label: 'Consultations' },
  { to: '/transparency', label: 'Transparency' },
  { to: '/#how-it-works', label: 'How It Works', anchor: true },
  { to: '/#who-it-serves', label: 'Who It Serves', anchor: true },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? 'bg-white/90 shadow-soft backdrop-blur-md' : 'bg-white/70 backdrop-blur-sm'
      }`}
    >
      <nav className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Logo />

        <div className="hidden items-center gap-5 lg:flex xl:gap-7">
          {LINKS.map((l) =>
            l.anchor ? (
              <Link key={l.to} to={l.to} className="py-2 text-sm font-medium text-ink/80 transition-colors hover:text-ink">
                {l.label}
              </Link>
            ) : (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `relative py-2 text-sm font-medium transition-colors ${isActive ? 'text-blue' : 'text-ink/80 hover:text-ink'} ${
                  l.wideOnly ? 'hidden xl:block' : ''
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-blue"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </>
              )}
            </NavLink>
            ),
          )}
        </div>

        <div className="hidden items-center gap-4 lg:flex">
          {user ? (
            <>
              <span className="hidden max-w-36 items-center gap-1.5 truncate text-sm text-muted xl:flex">
                <User size={16} /> <b className="truncate font-medium text-ink capitalize">{user.name}</b>
              </span>
              <Link to={homeFor(user)} className="btn btn-primary px-4 py-2 text-sm">
                {isAdmin ? <><ShieldCheck size={16} /> Admin</> : <><LayoutDashboard size={16} /> Dashboard</>}
              </Link>
              <button onClick={handleLogout} className="btn btn-ghost px-3 py-2 text-sm" aria-label="Log out" title="Log out">
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="flex items-center gap-1.5 text-sm font-medium text-ink/80 hover:text-ink">
                <User size={17} /> Login
              </Link>
              <Link to="/register" className="btn btn-primary px-4 py-2 text-sm">
                Get Started <ArrowRight size={16} />
              </Link>
            </>
          )}
        </div>

        <button
          className="grid size-11 place-items-center rounded-xl border border-line bg-white lg:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      <Marquee />

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-line bg-white lg:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {LINKS.map((l, i) => (
                <motion.div key={l.to} initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.05 }}>
                  {l.anchor ? (
                    <Link to={l.to} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-display text-lg font-semibold">
                      {l.label}
                    </Link>
                  ) : (
                    <NavLink
                      to={l.to}
                      end={l.to === '/'}
                      className={({ isActive }) =>
                        `block rounded-xl px-4 py-3 font-display text-lg font-semibold ${isActive ? 'bg-tint-blue text-blue' : ''}`
                      }
                    >
                      {l.label}
                    </NavLink>
                  )}
                </motion.div>
              ))}
              <div className="mt-3 flex gap-3">
                {user ? (
                  <>
                    <Link to={homeFor(user)} className="btn btn-primary flex-1">
                      {isAdmin ? <><ShieldCheck size={18} /> Admin</> : <><LayoutDashboard size={18} /> Dashboard</>}
                    </Link>
                    <button onClick={handleLogout} className="btn btn-ghost flex-1"><LogOut size={18} /> Log out</button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="btn btn-ghost flex-1">Login</Link>
                    <Link to="/register" className="btn btn-primary flex-1">Get Started</Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
