import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Loader2, MailCheck, MailWarning, Send } from 'lucide-react'
import { homeFor, useAuth } from '../context/AuthContext'
import { authService } from '../services/authService'
import { errorMessage } from '../api/client'
import { AuthShell, FormAlert } from '../components/auth/AuthShell'

/**
 * /verify-email                 → "check your inbox" with a resend button
 * /verify-email/:id/:hash?...   → opened from the email; confirms the signed link
 */
export default function VerifyEmail() {
  const { id, hash } = useParams()
  return id && hash ? <ConfirmLink id={id} hash={hash} /> : <Pending />
}

function ResendButton() {
  const [state, setState] = useState({ loading: false, message: '', error: '' })

  const resend = async () => {
    setState({ loading: true, message: '', error: '' })
    try {
      setState({ loading: false, message: await authService.resendVerification(), error: '' })
    } catch (err) {
      setState({ loading: false, message: '', error: errorMessage(err) })
    }
  }

  return (
    <div className="space-y-3">
      <FormAlert type="success">{state.message}</FormAlert>
      <FormAlert>{state.error}</FormAlert>
      <button type="button" onClick={resend} className="btn btn-ghost w-full" disabled={state.loading}>
        {state.loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} />} Resend verification email
      </button>
    </div>
  )
}

function Pending() {
  const { user, isAuthenticated, isVerified } = useAuth()

  if (isAuthenticated && isVerified) {
    return (
      <AuthShell title="You're verified" subtitle="Your email address is confirmed.">
        <Link to={homeFor(user)} className="btn btn-primary w-full">Go to your dashboard</Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Check your inbox" subtitle="One last step to activate your account.">
      <div className="space-y-5 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-tint-blue text-blue">
          <MailCheck size={30} />
        </span>
        <p className="text-sm text-muted">
          We sent a verification link to <b className="text-ink">{user?.email ?? 'your email address'}</b>. Click it to confirm your
          account. The link expires in 60 minutes.
        </p>
        {isAuthenticated ? (
          <>
            <ResendButton />
            <Link to="/dashboard" className="block text-sm underline">Continue to dashboard</Link>
          </>
        ) : (
          <Link to="/login" className="btn btn-primary w-full">Log in to resend the link</Link>
        )}
      </div>
    </AuthShell>
  )
}

function ConfirmLink({ id, hash }) {
  const { search } = useLocation()
  const { user, isAuthenticated, fetchUser } = useAuth()
  const [result, setResult] = useState({ status: 'loading', message: '' })
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return // StrictMode runs effects twice in development
    started.current = true
    authService
      .verifyEmail(id, hash, search)
      .then((message) => {
        setResult({ status: 'success', message })
        fetchUser().catch(() => {})
      })
      .catch((err) => setResult({ status: 'error', message: errorMessage(err, 'This link is invalid or has expired.') }))
  }, [id, hash, search, fetchUser])

  if (result.status === 'loading') {
    return (
      <AuthShell title="Verifying…" subtitle="Confirming your email address.">
        <div className="grid place-items-center py-6"><Loader2 className="animate-spin" size={32} /></div>
      </AuthShell>
    )
  }

  if (result.status === 'success') {
    return (
      <AuthShell title="Email verified" subtitle="Thank you for confirming your address.">
        <div className="space-y-5">
          <FormAlert type="success">{result.message}</FormAlert>
          <Link to={isAuthenticated ? homeFor(user) : '/login'} className="btn btn-primary w-full">
            {isAuthenticated ? 'Go to your dashboard' : 'Log in'}
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Link not valid" subtitle="We couldn't verify your email address.">
      <div className="space-y-5 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-tint-red text-neg">
          <MailWarning size={30} />
        </span>
        <FormAlert>{result.message}</FormAlert>
        {isAuthenticated ? <ResendButton /> : <Link to="/login" className="btn btn-primary w-full">Log in to request a new link</Link>}
      </div>
    </AuthShell>
  )
}
