import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Mail, Lock, User, Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import HeroBackground from '../components/home/HeroBackground'

const ROLES = ['Citizen', 'Participant', 'Moderator', 'Analyst', 'Reviewer', 'Consultation Manager', 'Organization Manager']

function AuthShell({ title, subtitle, children }) {
  return (
    <section className="relative isolate flex min-h-[calc(100vh-7.5rem)] items-center justify-center px-4 py-14 sm:px-6">
      <HeroBackground src="/images/auth-background.jpg" />
      <motion.div
        className="w-full max-w-md"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15 }}
      >
        <div className="text-center">
          <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
          <p className="mt-2 font-bold text-ink/70">{subtitle}</p>
        </div>
        <div className="card mt-5 bg-white/90 p-6 shadow-lift backdrop-blur-sm sm:p-8">{children}</div>
      </motion.div>
    </section>
  )
}

function Field({ icon: Icon, label, id, type = 'text', ...props }) {
  const [show, setShow] = useState(false)
  const isPassword = type === 'password'
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <Icon size={17} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input id={id} type={isPassword && show ? 'text' : type} className="input pl-11" {...props} />
        {isPassword && (
          <button type="button" onClick={() => setShow((s) => !s)} className="absolute top-1/2 right-3 -translate-y-1/2 text-muted" aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
    </div>
  )
}

export function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.email, form.password)
      navigate(location.state?.from || '/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to analyse feedback and review AI insights.">
      <form onSubmit={submit} className="space-y-5">
        <Field icon={Mail} id="email" label="Email" type="email" required autoComplete="email" placeholder="you@example.org" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field icon={Lock} id="password" label="Password" type="password" required autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <div className="flex justify-end text-sm"><a href="#" className="underline">Forgot password?</a></div>
        {error && <p className="text-sm text-rose" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading && <Loader2 size={18} className="animate-spin" />} Log in
        </button>
        <p className="text-center text-sm text-muted">
          New here? <Link to="/register" className="font-semibold text-ink underline">Create an account</Link>
        </p>
      </form>
    </AuthShell>
  )
}

export function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'Citizen' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    setError('')
    setLoading(true)
    try {
      await register(form)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Join the Programme" subtitle="Create an account to take part in public consultations.">
      <form onSubmit={submit} className="space-y-5">
        <Field icon={User} id="name" label="Full name" required autoComplete="name" placeholder="Your name" value={form.name} onChange={set('name')} />
        <Field icon={Mail} id="reg-email" label="Email" type="email" required autoComplete="email" placeholder="you@example.org" value={form.email} onChange={set('email')} />
        <Field icon={Lock} id="reg-password" label="Password" type="password" required autoComplete="new-password" placeholder="At least 8 characters" value={form.password} onChange={set('password')} />
        <div>
          <label htmlFor="role" className="label">I am joining as</label>
          <select id="role" className="input" value={form.role} onChange={set('role')}>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        {error && <p className="text-sm text-rose" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading && <Loader2 size={18} className="animate-spin" />} Create account
        </button>
        <p className="text-center text-sm text-muted">
          Already a member? <Link to="/login" className="font-semibold text-ink underline">Log in</Link>
        </p>
      </form>
    </AuthShell>
  )
}
