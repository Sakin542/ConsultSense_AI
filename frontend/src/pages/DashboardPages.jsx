// Secondary pages inside the dashboard layout.
import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Bell, CircleUserRound, MessageSquareText, Settings as SettingsIcon, ArrowRight, Loader2, User, Mail, Phone, Lock, KeyRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { authService } from '../services/authService'
import { errorMessage, fieldErrors } from '../api/client'
import { Panel, ActivityList, ProfileSummary } from '../components/dashboard/Widgets'
import { Field, FormAlert, PasswordChecklist, passwordIsStrong } from '../components/auth/AuthShell'

function PageTitle({ children, sub }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-extrabold">{children}</h1>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
  )
}

function EmptyState({ icon: Icon, title, text, cta }) {
  return (
    <div className="card grid place-items-center px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-tint-blue text-blue">
        <Icon size={28} />
      </span>
      <p className="mt-4 font-display text-lg font-bold">{title}</p>
      <p className="mt-1 max-w-md text-sm text-muted">{text}</p>
      {cta && (
        <Link to={cta.to} className="btn btn-dark mt-6 text-sm">
          {cta.label} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

export function Notifications() {
  const { data, loading } = useOutletContext()
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Replies, analysis results and updates on consultations you follow.">Notifications</PageTitle>
      <Panel icon={Bell} title="All activity">
        {loading || !data ? (
          <div className="grid place-items-center py-16"><Loader2 className="animate-spin" /></div>
        ) : (
          <ActivityList items={data.activity} />
        )}
      </Panel>
    </div>
  )
}

function ProfileForm() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '' })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ type: 'success', text: '' })
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setErrors({})
    setNotice({ type: 'success', text: '' })
    setSaving(true)
    try {
      const { user: updated, message } = await authService.updateProfile({ name: form.name, email: form.email, phone: form.phone || null })
      setUser(updated)
      setNotice({ type: 'success', text: message })
    } catch (err) {
      setErrors(fieldErrors(err))
      setNotice({ type: 'error', text: err.response?.status === 422 ? 'Please correct the highlighted fields.' : errorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field icon={User} id="profile-name" label="Full name" autoComplete="name" value={form.name} error={errors.name} onChange={set('name')} />
      <Field icon={Mail} id="profile-email" label="Email" type="email" autoComplete="email" value={form.email} error={errors.email} hint="Changing your email requires verifying the new address." onChange={set('email')} />
      <Field icon={Phone} id="profile-phone" label="Phone number (optional)" type="tel" autoComplete="tel" value={form.phone} error={errors.phone} onChange={set('phone')} />
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <button className="btn btn-primary" disabled={saving}>
        {saving && <Loader2 size={18} className="animate-spin" />} Save changes
      </button>
    </form>
  )
}

function ChangePasswordForm() {
  const empty = { current_password: '', password: '', password_confirmation: '' }
  const [form, setForm] = useState(empty)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ type: 'success', text: '' })
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const local = {}
    if (!passwordIsStrong(form.password)) local.password = 'Your new password does not meet all the requirements below.'
    if (form.password !== form.password_confirmation) local.password_confirmation = 'The passwords do not match.'
    setErrors(local)
    setNotice({ type: 'success', text: '' })
    if (Object.keys(local).length) return

    setSaving(true)
    try {
      setNotice({ type: 'success', text: await authService.changePassword(form) })
      setForm(empty)
    } catch (err) {
      setErrors(fieldErrors(err))
      setNotice({ type: 'error', text: err.response?.status === 422 ? '' : errorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field icon={Lock} id="current-password" label="Current password" type="password" autoComplete="current-password" value={form.current_password} error={errors.current_password} onChange={set('current_password')} />
      <div className="space-y-2.5">
        <Field icon={Lock} id="new-password" label="New password" type="password" autoComplete="new-password" value={form.password} error={errors.password} onChange={set('password')} />
        <PasswordChecklist password={form.password} />
      </div>
      <Field icon={Lock} id="new-password-confirmation" label="Confirm new password" type="password" autoComplete="new-password" value={form.password_confirmation} error={errors.password_confirmation} onChange={set('password_confirmation')} />
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <button className="btn btn-dark" disabled={saving}>
        {saving && <Loader2 size={18} className="animate-spin" />} Change password
      </button>
    </form>
  )
}

export function Profile() {
  const { user } = useAuth()
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle sub="How you appear when you comment without staying anonymous.">Your Profile</PageTitle>
      <Panel icon={CircleUserRound} title="Account">
        <ProfileSummary user={user} />
      </Panel>
      <Panel icon={User} title="Personal details" delay={0.1}>
        <ProfileForm />
      </Panel>
      <Panel icon={KeyRound} title="Password" delay={0.2}>
        <ChangePasswordForm />
      </Panel>
    </div>
  )
}

export function MyFeedback() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Every comment you have submitted, and how it was analysed.">My Feedback</PageTitle>
      <EmptyState
        icon={MessageSquareText}
        title="Your feedback history is coming soon"
        text="Once the platform API is connected, your submitted comments and their review status will be listed here."
        cta={{ to: '/consultations', label: 'Browse consultations' }}
      />
    </div>
  )
}

export function Settings() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Language, notifications and privacy preferences.">Settings</PageTitle>
      <EmptyState
        icon={SettingsIcon}
        title="Settings are coming soon"
        text="You will be able to choose your language, notification emails and default anonymity here."
      />
    </div>
  )
}
