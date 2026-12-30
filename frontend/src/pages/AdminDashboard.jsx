import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users, UserCheck, UserX, UserPlus, ShieldCheck, Search, Loader2, ChevronLeft, ChevronRight, BarChart3, ListTodo } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { adminService } from '../services/authService'
import { errorMessage } from '../api/client'
import { useAsync, useDebounced } from '../hooks'
import { Panel } from '../components/dashboard/Widgets'
import { FormAlert } from '../components/auth/AuthShell'

const ROLE_OPTIONS = [
  ['user', 'Citizen'],
  ['admin', 'Administrator'],
]

const WORK = [
  ['pending_comments', 'Comments to approve', '/admin/comments?view=pending'],
  ['pending_replies', 'Replies to approve', '/admin/comments?view=replies'],
  ['open_reports', 'Reported comments', '/admin/comments?view=reported'],
  ['ai_reviews', 'AI labels to check', '/admin/comments?view=review'],
  ['open_questions', 'Questions to answer', '/admin/questions'],
  ['open_alerts', 'Open alerts', '/admin/alerts'],
]

function Stat({ icon: Icon, label, value, tone, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="card flex items-center gap-4 p-5"
    >
      <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tone}`}>
        <Icon size={22} />
      </span>
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="font-display text-2xl font-extrabold tabular-nums">{value ?? '—'}</p>
      </div>
    </motion.div>
  )
}

function UserTable() {
  const { user: me } = useAuth()
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ loading: true, users: [], meta: null, error: '' })
  const [notice, setNotice] = useState({ type: 'success', text: '' })
  const [saving, setSaving] = useState(null)
  const q = useDebounced(search.trim())

  useEffect(() => setPage(1), [q, role])

  useEffect(() => {
    let alive = true
    setResult((r) => ({ ...r, loading: true, error: '' }))
    adminService
      .users({ page, per_page: 10, ...(q ? { search: q } : {}), ...(role ? { role } : {}) })
      .then((data) => alive && setResult({ loading: false, users: data.users, meta: data.meta, error: '' }))
      .catch((err) => alive && setResult({ loading: false, users: [], meta: null, error: errorMessage(err) }))
    return () => {
      alive = false
    }
  }, [page, q, role])

  const changeRole = async (target, nextRole) => {
    setSaving(target.id)
    setNotice({ type: 'success', text: '' })
    try {
      const updated = await adminService.updateRole(target.id, nextRole)
      setResult((r) => ({ ...r, users: r.users.map((u) => (u.id === updated.id ? updated : u)) }))
      setNotice({ type: 'success', text: `${updated.name} is now ${updated.role_label}.` })
    } catch (err) {
      setNotice({ type: 'error', text: errorMessage(err) })
    } finally {
      setSaving(null)
    }
  }

  const { meta } = result

  return (
    <Panel icon={Users} title="User management" delay={0.2}>
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" aria-label="Search users" className="input pl-10" />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Filter by role" className="input w-auto">
          <option value="">All roles</option>
          {ROLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>

      <div className="mb-3 space-y-2">
        <FormAlert type={notice.type}>{notice.text}</FormAlert>
        <FormAlert>{result.error}</FormAlert>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="py-2.5 pr-3 font-medium">Name</th>
              <th className="py-2.5 pr-3 font-medium">Email</th>
              <th className="py-2.5 pr-3 font-medium">Status</th>
              <th className="py-2.5 pr-3 font-medium">Joined</th>
              <th className="py-2.5 font-medium">Role</th>
            </tr>
          </thead>
          <tbody>
            {result.loading ? (
              <tr><td colSpan={5} className="py-10 text-center"><Loader2 className="inline animate-spin" /></td></tr>
            ) : result.users.length === 0 ? (
              <tr><td colSpan={5} className="py-10 text-center text-muted">No users match your filters.</td></tr>
            ) : (
              result.users.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0">
                  <td className="py-3 pr-3 font-medium">{u.name}{u.id === me?.id && <span className="ml-1.5 text-xs text-muted">(you)</span>}</td>
                  <td className="py-3 pr-3 text-muted">{u.email}</td>
                  <td className="py-3 pr-3">
                    <span className={`chip border-transparent text-xs ${u.email_verified ? 'bg-tint-green text-pos' : 'bg-tint-amber text-mix-text'}`}>
                      {u.email_verified ? 'Verified' : 'Unverified'}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-muted tabular-nums">{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={u.role}
                        disabled={u.id === me?.id || saving === u.id}
                        onChange={(e) => changeRole(u, e.target.value)}
                        aria-label={`Role for ${u.name}`}
                        title={u.id === me?.id ? 'You cannot change your own role' : undefined}
                        className="input w-auto py-1.5 text-sm disabled:opacity-60"
                      >
                        {ROLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                      {saving === u.id && <Loader2 size={16} className="animate-spin" />}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.last_page > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">Page {meta.current_page} of {meta.last_page} · {meta.total} users</span>
          <div className="flex gap-2">
            <button className="btn btn-ghost px-3 py-1.5" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
            <button className="btn btn-ghost px-3 py-1.5" disabled={page >= meta.last_page} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
          </div>
        </div>
      )}
    </Panel>
  )
}

export default function AdminDashboard() {
  const { user } = useAuth()
  const { data, loading, error } = useAsync(() => adminService.dashboard(), [])
  const stats = data?.users

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Administration</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Admin dashboard</h1>
          <p className="mt-2 text-muted">Signed in as {user?.name} · {user?.role_label}</p>
        </div>
        <Link to="/dashboard/analytics" className="btn btn-ghost text-sm"><BarChart3 size={16} /> Feedback analytics</Link>
      </div>

      {error && <FormAlert>{errorMessage(error)}</FormAlert>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat icon={Users} label="Total users" value={loading ? '…' : stats?.total} tone="bg-tint-blue text-blue" delay={0} />
        <Stat icon={UserCheck} label="Verified" value={loading ? '…' : stats?.verified} tone="bg-tint-green text-pos" delay={0.05} />
        <Stat icon={UserX} label="Unverified" value={loading ? '…' : stats?.unverified} tone="bg-tint-amber text-mix-text" delay={0.1} />
        <Stat icon={UserPlus} label="New this week" value={loading ? '…' : stats?.new_last_7_days} tone="bg-tint-purple text-plum" delay={0.15} />
        <Stat icon={ShieldCheck} label="Administrators" value={loading ? '…' : stats?.by_role?.admin} tone="bg-tint-red text-neg" delay={0.2} />
      </div>

      {data?.work && (
        <Panel icon={ListTodo} title="Waiting for you">
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {WORK.map(([key, label, to]) => (
              <li key={key}>
                <Link to={to} className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm hover:bg-cream">
                  {label} <b className={`tabular-nums ${data.work[key] ? 'text-blue' : 'text-muted'}`}>{data.work[key]}</b>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <UserTable />
    </div>
  )
}
