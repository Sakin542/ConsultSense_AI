// Building blocks for the citizen dashboard.
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight, ArrowUp, CalendarDays, MessageCircle, MessageSquareText, BrainCircuit, Flag, Reply, FileCheck2, ShieldCheck,
} from 'lucide-react'
import { useCountUp } from '../../hooks'
import { initials } from '../../layouts/DashboardLayout'

const ease = [0.22, 1, 0.36, 1]

export function Panel({ icon: Icon, title, action, children, className = '', delay = 0 }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease }}
      className={`card p-5 ${className}`}
    >
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2 className="flex items-center gap-2.5 text-[17px] font-bold">
          {Icon && <Icon size={21} strokeWidth={2} />} {title}
        </h2>
        {action && (
          <Link to={action.to} className="flex shrink-0 items-center gap-1 text-xs font-medium text-blue hover:underline">
            {action.label} <ArrowRight size={13} />
          </Link>
        )}
      </div>
      {children}
    </motion.section>
  )
}

const TINTS = {
  amber: 'bg-tint-amber text-[#c47a06]',
  green: 'bg-tint-green text-pos',
  blue: 'bg-tint-blue text-blue',
  purple: 'bg-tint-purple text-plum',
  red: 'bg-tint-red text-neg',
}

export function StatCard({ icon: Icon, tone, label, value, thisMonth, art, delay = 0 }) {
  const [ref, v] = useCountUp(value, 1100)
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease }}
      whileHover={{ y: -4 }}
      className="card relative min-h-40 overflow-hidden p-4 sm:p-5"
    >
      <span className={`grid size-13 place-items-center rounded-2xl ${TINTS[tone]}`}>
        <Icon size={24} strokeWidth={1.8} />
      </span>
      <p className="mt-4 text-sm font-medium">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums">{Math.round(v)}</p>
      <p className="mt-1 flex items-center gap-1 text-xs text-pos">
        <ArrowUp size={12} /> {thisMonth} this month
      </p>
      {art && <img src={art} alt="" className="pointer-events-none absolute right-3 bottom-3 h-16 w-auto" />}
    </motion.div>
  )
}

const fmtDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

const STATUS_PILL = {
  published: ['Active', 'border-transparent bg-tint-green text-pos'],
  closing: ['Closing soon', 'border-transparent bg-tint-amber text-mix-text'],
}

const CATEGORY_CHIP = {
  Transportation: 'bg-tint-blue text-blue',
  Environment: 'bg-tint-green text-pos',
  Healthcare: 'bg-tint-red text-neg',
  Education: 'bg-tint-amber text-mix-text',
  'Urban Development': 'bg-tint-purple text-plum',
}

export function RecommendedItem({ c, delay = 0 }) {
  const [label, cls] = STATUS_PILL[c.status] ?? [c.status, 'bg-tint-gray text-muted']
  return (
    <motion.li
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay, ease }}
      className="flex flex-col gap-4 border-b border-line py-4 first:pt-0 last:border-0 last:pb-0 sm:flex-row"
    >
      <img src={c.image} alt="" loading="lazy" className="h-36 w-full shrink-0 rounded-lg object-cover sm:h-28 sm:w-29" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className={`chip border-transparent font-medium ${CATEGORY_CHIP[c.category] ?? 'bg-tint-gray'}`}>{c.category}</span>
          <span className={`chip px-3 font-medium ${cls}`}>{label}</span>
        </div>
        <h3 className="mt-1.5 text-sm font-bold">{c.title}</h3>
        <div className="mt-1 flex items-end gap-3">
          <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-muted">{c.summary}</p>
          <Link
            to={`/consultations/${c.id}`}
            className="flex shrink-0 items-center gap-1 rounded-lg border border-blue/40 px-3 py-1.5 text-xs font-medium text-blue transition-colors hover:bg-tint-blue"
          >
            View Details <ArrowRight size={12} />
          </Link>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
          <span className="flex items-center gap-1.5"><CalendarDays size={13} /> {fmtDate(c.startDate)} – {fmtDate(c.endDate)}</span>
          <span className="flex items-center gap-1.5"><MessageCircle size={13} /> {compact.format(c.commentsCount).toLowerCase()} comments</span>
        </div>
      </div>
    </motion.li>
  )
}

const DONUT_COLORS = { positive: '#1a9a6c', neutral: '#3b7be8', negative: '#ef4444' }

/** Comment-weighted sentiment across consultations; mixed counts as neutral. */
export function sentimentShare(consultations) {
  const total = consultations.reduce((s, c) => s + c.commentsCount, 0) || 1
  const pct = (key) => Math.round(consultations.reduce((s, c) => s + c.commentsCount * c.sentiment[key], 0) / total)
  const positive = pct('positive')
  const negative = pct('negative')
  return { positive, neutral: 100 - positive - negative, negative }
}

export function SentimentDonut({ share }) {
  const r = 54
  const c = 2 * Math.PI * r
  let offset = 0
  const segs = ['positive', 'neutral', 'negative'].map((k) => {
    const len = (share[k] / 100) * c
    const seg = { k, len, offset }
    offset += len
    return seg
  })
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 140 140" className="size-full -rotate-90" role="img" aria-label={`${share.positive}% positive, ${share.neutral}% neutral, ${share.negative}% negative`}>
          {segs.map(({ k, len, offset: o }, i) => (
            <motion.circle
              key={k}
              cx="70" cy="70" r={r} fill="none" stroke={DONUT_COLORS[k]} strokeWidth="22"
              strokeDashoffset={-o}
              initial={{ strokeDasharray: `0 ${c}` }}
              animate={{ strokeDasharray: `${Math.max(len - 1.5, 0)} ${c}` }}
              transition={{ duration: 0.9, delay: 0.2 + i * 0.2, ease }}
            />
          ))}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <p className="font-display text-3xl font-bold tabular-nums">{share.positive}%</p>
          <p className="text-xs text-ink/70">Positive</p>
        </div>
      </div>
      <ul className="w-full space-y-5 text-sm">
        {['positive', 'neutral', 'negative'].map((k) => (
          <li key={k} className="flex items-center gap-3">
            <span className="size-2.5 rounded-full" style={{ background: DONUT_COLORS[k] }} />
            <span className="capitalize">{k}</span>
            <span className="ml-auto tabular-nums">{share[k]}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const BAR_COLORS = ['#3b7be8', '#1a9a6c', '#7c4ddb', '#f5a524', '#2ec4c4']

/** Share of all comments per category, largest first. */
export function topicShare(consultations, limit = 5) {
  const total = consultations.reduce((s, c) => s + c.commentsCount, 0) || 1
  const byCat = {}
  consultations.forEach((c) => (byCat[c.category] = (byCat[c.category] ?? 0) + c.commentsCount))
  return Object.entries(byCat)
    .map(([name, n]) => ({ name, pct: Math.round((n / total) * 100) }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, limit)
}

export function TopicBars({ topics }) {
  const max = Math.max(...topics.map((t) => t.pct), 1)
  return (
    <ul className="space-y-2">
      {topics.map((t, i) => (
        <li key={t.name}>
          <p className="text-[13px]">{t.name}</p>
          <div className="flex items-center gap-4">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tint-gray">
              <motion.div
                className="h-full rounded-full"
                style={{ background: BAR_COLORS[i % BAR_COLORS.length] }}
                initial={{ width: 0 }}
                animate={{ width: `${(t.pct / max) * 60}%` }}
                transition={{ duration: 0.8, delay: 0.2 + i * 0.08, ease }}
              />
            </div>
            <span className="w-9 text-right text-[13px] tabular-nums">{t.pct}%</span>
          </div>
        </li>
      ))}
    </ul>
  )
}

const ACTIVITY = {
  comment_approved: [MessageSquareText, 'green'],
  comment_rejected: [Flag, 'red'],
  comment_reply: [Reply, 'blue'],
  question_answered: [Reply, 'blue'],
  ai_alert: [BrainCircuit, 'purple'],
  consultation_published: [FileCheck2, 'green'],
  consultation_closing: [CalendarDays, 'amber'],
  outcome_published: [FileCheck2, 'green'],
}

export function timeAgo(minutes) {
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const h = Math.round(minutes / 60)
  if (h < 24) return `${h} hour${h === 1 ? '' : 's'} ago`
  const d = Math.round(h / 24)
  return `${d} day${d === 1 ? '' : 's'} ago`
}

export function ActivityList({ items, onOpen }) {
  if (!items.length) return <p className="py-6 text-center text-sm text-muted">Nothing here yet.</p>
  return (
    <ul className="divide-y divide-line">
      {items.map((a, i) => {
        const [Icon, tone] = ACTIVITY[a.type] ?? ACTIVITY.comment_reply
        return (
          <motion.li
            key={a.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, delay: 0.1 + i * 0.06, ease }}
            className="flex items-center gap-4 py-3 first:pt-1 last:pb-1"
          >
            <span className={`grid size-12 shrink-0 place-items-center rounded-full ${TINTS[tone]}`}>
              <Icon size={21} strokeWidth={1.8} />
            </span>
            <div className="min-w-0 flex-1 leading-snug">
              <p className="flex items-center gap-1.5 text-xs font-medium">
                {a.unread && <span className="size-2 rounded-full bg-blue" title="Unread" />}
                {a.url ? <Link to={a.url} onClick={() => onOpen?.(a)} className="hover:underline">{a.title}</Link> : a.title}
              </p>
              {a.detail && <p className="truncate text-xs text-muted">{a.detail}</p>}
              <p className="mt-0.5 text-[11px] text-muted">{timeAgo(a.minutesAgo)}</p>
            </div>
          </motion.li>
        )
      })}
    </ul>
  )
}

const PROFILE_FIELDS = ['name', 'email', 'phone', 'stakeholder_type', 'district']

export function ProfileSummary({ user }) {
  const done = PROFILE_FIELDS.filter((f) => user?.[f]).length
  const pct = Math.round((done / PROFILE_FIELDS.length) * 100)
  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-tint-blue font-display text-xl font-bold text-blue">
          {initials(user?.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold capitalize">{user?.name}</p>
          <p className="truncate text-xs text-muted">{user?.email}</p>
          <span className="chip mt-1.5 border-transparent bg-tint-green font-medium text-pos"><ShieldCheck size={13} /> {user?.role_label ?? user?.role}</span>
        </div>
      </div>
      <div className="mt-6 flex justify-between text-xs">
        <span>Profile Completion</span>
        <span className="tabular-nums">{pct}%</span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-tint-gray">
        <motion.div className="h-full rounded-full bg-[#2f6fdf]" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.8, ease }} />
      </div>
    </div>
  )
}
