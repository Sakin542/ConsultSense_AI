import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Building2, CalendarDays, MessageSquare, Send, Loader2, Reply, Flag, EyeOff, Languages } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { consultationService, commentService } from '../services'
import { useAsync } from '../hooks'
import { useAuth } from '../context/AuthContext'
import { StatusBadge, SentimentBadge, ProvenanceBadge, Tag } from '../components/ui/Badges'
import { SENTIMENT_COLORS } from '../components/SentimentBar'
import Lifecycle from '../components/Lifecycle'
import { Reveal } from '../components/ui/Motion'

const timeAgo = (iso) => {
  const mins = Math.round((Date.now() - new Date(iso)) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`
  return `${Math.round(mins / 1440)}d ago`
}

function SentimentDonut({ sentiment }) {
  const rows = ['positive', 'neutral', 'mixed', 'negative'].map((k) => ({ key: k, name: k[0].toUpperCase() + k.slice(1), value: sentiment[k] }))
  const top = [...rows].sort((a, b) => b.value - a.value)[0]
  return (
    <div>
      <div className="relative h-48">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={rows} dataKey="value" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="#fff" strokeWidth={2} startAngle={90} endAngle={-270}>
              {rows.map((r) => <Cell key={r.key} fill={SENTIMENT_COLORS[r.key]} />)}
            </Pie>
            <Tooltip formatter={(v) => `${v}%`} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-3xl font-bold">{top.value}%</p>
            <p className="text-xs text-muted">{top.name}</p>
          </div>
        </div>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-2">
            <span className="size-3 rounded-full" style={{ background: SENTIMENT_COLORS[r.key] }} />
            {r.name} <b className="ml-auto tabular-nums">{r.value}%</b>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CommentItem({ c }) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: -12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="card p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-9 place-items-center rounded-full border border-line bg-peach font-display font-bold">
          {c.anonymous ? <EyeOff size={15} /> : c.author[0]}
        </span>
        <span className="font-semibold">{c.author}</span>
        <span className="text-sm text-muted">· {timeAgo(c.createdAt)}</span>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted"><Languages size={13} /> {c.language}</span>
      </div>
      <p className="mt-3 leading-relaxed">{c.text}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <SentimentBadge value={c.sentiment} confidence={c.confidence} />
        <Tag>{c.opinion}</Tag>
        {c.emotion !== 'Neutral' && <Tag>{c.emotion}</Tag>}
        <ProvenanceBadge kind={c.review === 'human' ? 'human' : 'ai'} />
      </div>
      <div className="mt-4 flex gap-4 border-t border-line pt-3 text-sm text-muted">
        <button className="flex items-center gap-1.5 hover:text-ink"><Reply size={15} /> Reply {c.replies > 0 && `(${c.replies})`}</button>
        <button className="flex items-center gap-1.5 hover:text-rose"><Flag size={15} /> Report</button>
      </div>
    </motion.li>
  )
}

function CommentForm({ consultationId, onCreated, disabled }) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [anonymous, setAnonymous] = useState(!user)
  const [sending, setSending] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (text.trim().length < 5) return
    setSending(true)
    const created = await commentService.create(consultationId, { text: text.trim(), anonymous, author: user?.name })
    onCreated(created)
    setText('')
    setSending(false)
  }

  if (disabled) {
    return (
      <div className="card bg-cream p-5 text-center text-muted">
        Participation for this consultation is closed. You can still read the feedback below.
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="card relative p-5">
      <label htmlFor="comment" className="label text-base">Share your feedback</label>
      <textarea
        id="comment"
        rows={4}
        className="input resize-none"
        placeholder="English, বাংলা, or both — write freely."
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-ink" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Post anonymously
        </label>
        <button className="btn btn-primary py-2" disabled={sending || text.trim().length < 5}>
          {sending ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
          {sending ? 'Analyzing…' : 'Submit'}
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">Comments are moderated, then analysed by AI. Results are reviewed by people.</p>
    </form>
  )
}

export default function ConsultationDetail() {
  const { id } = useParams()
  const { data: c, loading, error } = useAsync(() => consultationService.get(id), [id])
  const comments = useAsync(() => commentService.list(id), [id])
  const [list, setList] = useState([])
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    if (comments.data) setList(comments.data)
  }, [comments.data])

  if (loading) {
    return <div className="mx-auto grid max-w-7xl place-items-center px-4 py-32"><Loader2 className="animate-spin" size={36} /></div>
  }
  if (error || !c) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <p className="font-display text-2xl font-bold">Consultation not found</p>
        <Link to="/consultations" className="btn btn-ghost mt-6">Back to consultations</Link>
      </div>
    )
  }

  const open = ['published', 'closing'].includes(c.status)
  const shown = filter === 'all' ? list : list.filter((x) => x.sentiment === filter)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/consultations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} /> All consultations
      </Link>

      <Reveal className="relative mt-6">
        <div className="flex flex-wrap gap-2">
          <Tag>{c.category}</Tag>
          <StatusBadge status={c.status} />
        </div>
        <h1 className="mt-4 max-w-4xl text-4xl leading-tight font-bold sm:text-5xl">{c.title}</h1>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-muted">
          <span className="flex items-center gap-1.5"><Building2 size={16} /> {c.organization}</span>
          <span className="flex items-center gap-1.5"><CalendarDays size={16} /> {c.startDate} → {c.endDate}</span>
          <span className="flex items-center gap-1.5"><MessageSquare size={16} /> {c.commentsCount.toLocaleString()} comments</span>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="card mt-8 p-5">
        <Lifecycle status={c.status} />
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          <Reveal>
            <h2 className="text-2xl font-bold">About this proposal</h2>
            <p className="mt-3 text-lg leading-relaxed">{c.description}</p>
            <h3 className="mt-8 text-xl font-bold">Consultation questions</h3>
            <ol className="mt-4 space-y-3">
              {c.questions.map((q, i) => (
                <li key={q} className="flex gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-gold font-display text-sm font-bold">{i + 1}</span>
                  <span className="pt-1">{q}</span>
                </li>
              ))}
            </ol>
          </Reveal>

          <CommentForm consultationId={c.id} disabled={!open} onCreated={(n) => setList((l) => [n, ...l])} />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold">Public feedback</h2>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'positive', 'neutral', 'mixed', 'negative'].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`chip capitalize transition-colors ${filter === f ? 'bg-ink text-white' : 'bg-white hover:bg-cream'}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            {comments.loading ? (
              <div className="mt-6 space-y-4">{[0, 1, 2].map((i) => <div key={i} className="card h-36 animate-pulse bg-cream" />)}</div>
            ) : (
              <ul className="mt-6 space-y-4">
                <AnimatePresence initial={false}>
                  {shown.map((cm) => <CommentItem key={cm.id} c={cm} />)}
                </AnimatePresence>
                {!shown.length && <p className="text-muted">No comments in this view.</p>}
              </ul>
            )}
          </div>
        </div>

        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="card p-5">
            <p className="font-display text-lg font-bold">Sentiment overview</p>
            <p className="mb-2 text-xs text-muted">Aggregated · AI-generated</p>
            {c.commentsCount ? <SentimentDonut sentiment={c.sentiment} /> : <p className="py-6 text-sm text-muted">No feedback yet.</p>}
          </div>
          <div className="card p-5">
            <p className="font-display text-lg font-bold">Main topics</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {c.topics.map((t) => <span key={t} className="chip bg-peach font-medium">{t}</span>)}
            </div>
          </div>
          <div className="card bg-cream p-5 text-sm">
            <p className="font-display font-bold">Languages accepted</p>
            <p className="mt-1 text-muted">{c.languages.join(' · ')}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
