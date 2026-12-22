import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { Loader2, Mail, Lock, User, Phone } from 'lucide-react'
import { homeFor, useAuth } from '../context/AuthContext'
import { errorMessage, fieldErrors } from '../api/client'
import { AuthShell, Field, FormAlert, PasswordChecklist, passwordIsStrong } from '../components/auth/AuthShell'
import { AuthLoader } from '../components/auth/ProtectedRoute'

/**
 * Login/register pages are for guests. Once the user is signed in (already,
 * or by submitting the form) this redirects to `target`, or their dashboard.
 */
function useGuestOnly(target) {
  const { status, user } = useAuth()
  if (status === 'loading') return <AuthLoader />
  if (status === 'authenticated') return <Navigate to={target ?? homeFor(user)} replace />
  return null
}

export function Login() {
  const { login } = useAuth()
  const location = useLocation()
  const from = location.state?.from
  const [form, setForm] = useState({ email: '', password: '', remember: false })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const guard = useGuestOnly(from && from !== '/login' ? from : undefined)
  if (guard) return guard

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setErrors({})
    setLoading(true)
    try {
      await login(form) // the guard above redirects once the user is set
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(err.response?.status === 422 ? '' : errorMessage(err, 'Invalid credentials.'))
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to take part in consultations and follow AI insights.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <FormAlert type="success">{location.state?.notice}</FormAlert>
        <Field icon={Mail} id="email" label="Email" type="email" required autoComplete="email" placeholder="you@example.org" value={form.email} error={errors.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Field icon={Lock} id="password" label="Password" type="password" required autoComplete="current-password" placeholder="••••••••" value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" className="size-4 accent-blue" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
            Remember me
          </label>
          <Link to="/forgot-password" className="underline">Forgot password?</Link>
        </div>
        <FormAlert>{error}</FormAlert>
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
  const [registered, setRegistered] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const guard = useGuestOnly(registered ? '/verify-email' : undefined)
  if (guard) return guard

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const local = {}
    if (!passwordIsStrong(form.password)) local.password = 'Your password does not meet all the requirements below.'
    if (form.password !== form.password_confirmation) local.password_confirmation = 'The passwords do not match.'
    setErrors(local)
    setError('')
    if (Object.keys(local).length) return

    setLoading(true)
    try {
      setRegistered(true)
      await register(form)
    } catch (err) {
      setRegistered(false)
      setErrors(fieldErrors(err))
      setError(err.response?.status === 422 ? 'Please correct the highlighted fields.' : errorMessage(err, 'Registration failed. Please try again.'))
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Join the Programme" subtitle="Create a citizen account to take part in public consultations.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field icon={User} id="name" label="Full name" required autoComplete="name" placeholder="Your name" value={form.name} error={errors.name} onChange={set('name')} />
        <Field icon={Mail} id="reg-email" label="Email" type="email" required autoComplete="email" placeholder="you@example.org" value={form.email} error={errors.email} onChange={set('email')} />
        <Field icon={Phone} id="phone" label="Phone number (optional)" type="tel" autoComplete="tel" placeholder="+8801712345678" value={form.phone} error={errors.phone} onChange={set('phone')} />
        <div className="space-y-2.5">
          <Field icon={Lock} id="reg-password" label="Password" type="password" required autoComplete="new-password" placeholder="Create a strong password" value={form.password} error={errors.password} onChange={set('password')} />
          <PasswordChecklist password={form.password} />
        </div>
        <Field icon={Lock} id="password-confirmation" label="Confirm password" type="password" required autoComplete="new-password" placeholder="Repeat your password" value={form.password_confirmation} error={errors.password_confirmation} onChange={set('password_confirmation')} />
        <FormAlert>{error}</FormAlert>
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading && <Loader2 size={18} className="animate-spin" />} Create account
        </button>
        <p className="text-center text-xs text-muted">
          Staff accounts (administrators) are created by the platform team, not through this form.
        </p>
        <p className="text-center text-sm text-muted">
          Already a member? <Link to="/login" className="font-semibold text-ink underline">Log in</Link>
        </p>
      </form>
    </AuthShell>
  )
}
