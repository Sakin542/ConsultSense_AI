// Secondary pages inside the dashboard layout.
import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { ArrowRight, Bell, Bookmark, CircleUserRound, Download, KeyRound, Loader2, Lock, Mail, MessageSquareText, Phone, Trash2, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { accountService, authService, consultationService } from '../services'
import { useAction, useAsync } from '../hooks'
import { DISTRICTS, STAKEHOLDERS, humanize } from '../lib/labels'
import { saveFile } from '../lib/files'
import CommentItem from '../components/consultation/CommentItem'
import { Pager } from '../components/admin/Kit'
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
  const { reload } = useOutletContext()
  const [page, setPage] = useState(1)
  const { data, loading, error, setData } = useAsync(() => accountService.notifications({ page }), [page])

  const markRead = async (item) => {
    if (item && !item.unread) return
    await accountService.markRead(item?.id)
    setData((d) => d && { ...d, unread: item ? d.unread - 1 : 0, notifications: d.notifications.map((n) => (!item || n.id === item.id ? { ...n, unread: false } : n)) })
    reload()
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Replies, decisions about your comments, and news from consultations you follow.">Notifications</PageTitle>
      <Panel icon={Bell} title="All activity">
        {error && <FormAlert>{errorMessage(error)}</FormAlert>}
        {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin" /></div>}
        {data && !loading && (
          <>
            {data.unread > 0 && <button onClick={() => markRead()} className="mb-3 text-sm text-blue hover:underline">Mark all as read</button>}
            <ActivityList items={data.notifications} onOpen={markRead} />
            <Pager meta={data.meta} onPage={setPage} />
          </>
        )}
      </Panel>
    </div>
  )
}

function ProfileForm() {
  const { user, setUser } = useAuth()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', stakeholder_type: user?.stakeholder_type ?? 'citizen', district: user?.district ?? '' })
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
      const { user: updated, message } = await authService.updateProfile({ ...form, phone: form.phone || null, district: form.district || null })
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-group" className="label">I take part as</label>
          <select id="profile-group" className="input" value={form.stakeholder_type} onChange={set('stakeholder_type')}>
            {STAKEHOLDERS.map((s) => <option key={s} value={s}>{s === 'ngo' ? 'NGO' : humanize(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="profile-district" className="label">District (optional)</label>
          <select id="profile-district" className="input" value={form.district} onChange={set('district')}>
            <option value="">Not given</option>
            {DISTRICTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
      </div>
      <p className="text-xs text-muted">Used only for group statistics. Groups that are small enough to identify someone are never shown.</p>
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

const CONTRIBUTION_STATUS = { pending: 'Not reviewed yet', reviewed: 'Reviewed', accepted: 'Accepted', rejected: 'Not accepted', open: 'Waiting for an answer', answered: 'Answered' }

function Contributions({ title, items }) {
  if (!items.length) return null
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-3 space-y-3">
        {items.map((s) => (
          <li key={s.id} className="card p-4">
            <p>{s.text}</p>
            {s.answer && <p className="mt-2 rounded-lg bg-tint-blue p-3 text-sm whitespace-pre-line">{s.answer}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <Link to={`/consultations/${s.consultationId}`} className="font-semibold text-blue hover:underline">{s.consultation}</Link>
              <span className="chip bg-white">{CONTRIBUTION_STATUS[s.status]}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function MyFeedback() {
  const [page, setPage] = useState(1)
  const { data, loading, error, setData } = useAsync(() => accountService.comments({ page }), [page])
  const { data: more } = useAsync(() => accountService.contributions(), [])
  const change = (fn) => setData((d) => ({ ...d, comments: fn(d.comments) }))

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Every comment you have submitted, its status and how it was analysed.">My Feedback</PageTitle>
      {error && <FormAlert>{errorMessage(error)}</FormAlert>}
      {loading && <div className="grid place-items-center py-16"><Loader2 className="animate-spin" /></div>}
      {data && !loading && !data.comments.length && (
        <EmptyState icon={MessageSquareText} title="You have not commented yet" text="Your comments, their status and the replies you receive appear here." cta={{ to: '/consultations', label: 'Browse consultations' }} />
      )}
      {data && !loading && (
        <>
          <ul className="space-y-4">
            {data.comments.map((c) => (
              <CommentItem key={c.id} c={c} showConsultation onChange={(n) => change((l) => l.map((x) => (x.id === n.id ? n : x)))} onRemove={(id) => change((l) => l.filter((x) => x.id !== id))} />
            ))}
          </ul>
          <Pager meta={data.meta} onPage={setPage} />
        </>
      )}
      {more && <Contributions title="Your suggestions" items={more.suggestions} />}
      {more && <Contributions title="Your questions" items={more.questions} />}
    </div>
  )
}

function SavedConsultations() {
  const { data } = useAsync(() => consultationService.list({ saved: 1 }), [])
  return (
    <Panel icon={Bookmark} title="Saved consultations">
      {!data && <Loader2 className="animate-spin" />}
      {data && !data.length && <p className="text-sm text-muted">Save a consultation to hear before it closes.</p>}
      <ul className="space-y-2">
        {data?.map((c) => <li key={c.id}><Link to={`/consultations/${c.id}`} className="text-blue hover:underline">{c.title}</Link></li>)}
      </ul>
    </Panel>
  )
}

export function Settings() {
  const { setUser } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const data = useAction()
  const removal = useAction()

  const download = () => data.run('export', async () => saveFile(await accountService.exportData(), 'my-consultsense-data.json'), 'Your copy was downloaded.')
  const remove = async (e) => {
    e.preventDefault()
    if (await removal.run('delete', () => accountService.deleteAccount(password))) {
      setUser(null)
      navigate('/', { replace: true })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageTitle sub="Your data and the consultations you follow.">Settings</PageTitle>
      <SavedConsultations />
      <Panel icon={Download} title="Your data" delay={0.1}>
        <p className="mb-4 text-sm text-muted">Download everything we store about you: your profile, comments, answers, and the AI labels on your comments.</p>
        <button onClick={download} disabled={data.busy} className="btn btn-dark py-2 text-sm">{data.busy && <Loader2 size={16} className="animate-spin" />} Download my data</button>
        <div className="mt-3"><FormAlert type={data.notice.type}>{data.notice.text}</FormAlert></div>
      </Panel>
      <Panel icon={Trash2} title="Delete account" delay={0.2}>
        <p className="mb-4 text-sm text-muted">This cannot be undone. Your profile and unpublished comments are deleted. Published comments stay in the public record without your name.</p>
        <form onSubmit={remove} className="space-y-3">
          <Field icon={Lock} id="delete-password" label="Your password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <FormAlert type={removal.notice.type}>{removal.notice.text}</FormAlert>
          <button className="btn border-rose bg-white text-rose" disabled={removal.busy || !password}>Delete my account</button>
        </form>
      </Panel>
    </div>
  )
}
