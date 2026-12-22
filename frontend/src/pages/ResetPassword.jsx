import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Loader2, Lock, Mail } from 'lucide-react'
import { authService } from '../services/authService'
import { errorMessage, fieldErrors } from '../api/client'
import { AuthShell, Field, FormAlert, PasswordChecklist, passwordIsStrong } from '../components/auth/AuthShell'

/** Opened from the password reset email: /reset-password?token=...&email=... */
export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const token = params.get('token') ?? ''
  const [form, setForm] = useState({ email: params.get('email') ?? '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  if (!token) {
    return (
      <AuthShell title="Invalid link" subtitle="This password reset link is incomplete.">
        <div className="space-y-5">
          <FormAlert>Open the link from your email again, or request a new one.</FormAlert>
          <Link to="/forgot-password" className="btn btn-primary w-full">Request a new link</Link>
        </div>
      </AuthShell>
    )
  }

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
      const notice = await authService.resetPassword({ token, ...form })
      navigate('/login', { replace: true, state: { notice } })
    } catch (err) {
      const fields = fieldErrors(err)
      setErrors(fields)
      setError(fields.token ?? (err.response?.status === 422 ? '' : errorMessage(err)))
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Choose a new password" subtitle="You'll be signed out of every device.">
      <form onSubmit={submit} className="space-y-5" noValidate>
        <Field icon={Mail} id="email" label="Email" type="email" required autoComplete="email" value={form.email} error={errors.email} onChange={set('email')} />
        <div className="space-y-2.5">
          <Field icon={Lock} id="password" label="New password" type="password" required autoComplete="new-password" value={form.password} error={errors.password} onChange={set('password')} />
          <PasswordChecklist password={form.password} />
        </div>
        <Field icon={Lock} id="password-confirmation" label="Confirm new password" type="password" required autoComplete="new-password" value={form.password_confirmation} error={errors.password_confirmation} onChange={set('password_confirmation')} />
        <FormAlert>{error}</FormAlert>
        {errors.token && <Link to="/forgot-password" className="block text-center text-sm underline">Request a new reset link</Link>}
        <button className="btn btn-primary w-full" disabled={loading}>
          {loading && <Loader2 size={18} className="animate-spin" />} Reset password
        </button>
      </form>
    </AuthShell>
  )
}
