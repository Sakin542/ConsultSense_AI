import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Mail } from 'lucide-react'
import { authService } from '../services/authService'
import { errorMessage, fieldErrors } from '../api/client'
import { AuthShell, Field, FormAlert } from '../components/auth/AuthShell'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setErrors({})
    setLoading(true)
    try {
      setSent(await authService.forgotPassword(email))
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(err.response?.status === 422 ? '' : errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Forgot password?" subtitle="We'll email you a link to choose a new one.">
      {sent ? (
        <div className="space-y-5">
          <FormAlert type="success">{sent}</FormAlert>
          <p className="text-sm text-muted">The link expires in 60 minutes. Check your spam folder if it doesn't arrive.</p>
          <Link to="/login" className="btn btn-primary w-full">Back to login</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5" noValidate>
          <Field icon={Mail} id="email" label="Email" type="email" required autoComplete="email" placeholder="you@example.org" value={email} error={errors.email} onChange={(e) => setEmail(e.target.value)} />
          <FormAlert>{error}</FormAlert>
          <button className="btn btn-primary w-full" disabled={loading}>
            {loading && <Loader2 size={18} className="animate-spin" />} Send reset link
          </button>
          <p className="text-center text-sm text-muted">
            Remembered it? <Link to="/login" className="font-semibold text-ink underline">Log in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  )
}
