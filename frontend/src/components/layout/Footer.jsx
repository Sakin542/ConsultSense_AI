import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Logo } from './Navbar'

const linkCls = 'text-white/60 transition-colors hover:text-white'

function Column({ title, children }) {
  return (
    <div>
      <h4 className="mb-3 font-bold">{title}</h4>
      <ul className="space-y-2">{children}</ul>
    </div>
  )
}

export default function Footer() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <footer className="relative mt-24 overflow-hidden bg-ink text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:grid-cols-3 sm:px-6 lg:grid-cols-5">
        <div className="sm:col-span-3 lg:col-span-2">
          <Logo />
          <p className="mt-4 max-w-md text-white/60">
            From public comments to structured intelligence. An AI-assisted platform — every AI result is reviewed by
            people before it informs an official outcome.
          </p>
        </div>
        <Column title="Platform">
          <li><Link className={linkCls} to="/consultations">Consultations</Link></li>
          <li><Link className={linkCls} to="/transparency">Public Transparency</Link></li>
          <li><Link className={linkCls} to="/dashboard">Dashboard</Link></li>
        </Column>
        <Column title="Learn">
          <li><Link className={linkCls} to="/#about">About us</Link></li>
          <li><Link className={linkCls} to="/#how-it-works">How it works</Link></li>
          <li><Link className={linkCls} to="/#who-it-serves">Who it serves</Link></li>
        </Column>
        <Column title="Account">
          {user ? (
            <>
              <li><Link className={linkCls} to="/dashboard/profile">Your profile</Link></li>
              <li><Link className={linkCls} to="/dashboard/notifications">Notifications</Link></li>
              <li><button onClick={handleLogout} className={linkCls}>Log out</button></li>
            </>
          ) : (
            <>
              <li><Link className={linkCls} to="/register">Create an account</Link></li>
              <li><Link className={linkCls} to="/login">Log in</Link></li>
            </>
          )}
        </Column>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-sm text-white/50">
        © {new Date().getFullYear()} ConsultSense AI · E-Consultation · NLP · Transparency
      </div>
    </footer>
  )
}
