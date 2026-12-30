import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { ArrowLeft, Bookmark, BookmarkCheck, Building2, CalendarDays, Loader2, MessageSquare } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { errorMessage } from '../api/client'
import { consultationService, commentService } from '../services'
import { useAction, useAsync } from '../hooks'
import { useAuth } from '../context/AuthContext'
import { formatDate } from '../lib/labels'
import { StatusBadge, Tag } from '../components/ui/Badges'
import { SENTIMENT_COLORS } from '../components/SentimentBar'
import Lifecycle from '../components/Lifecycle'
import { Reveal } from '../components/ui/Motion'
import CommentForm from '../components/consultation/CommentForm'
import CommentItem from '../components/consultation/CommentItem'
import { AskAssistant, Documents, PlainSummary, Questions, SuggestionForm } from '../components/consultation/Tools'
import { AnsweredQuestions, ApprovedReport, Outcome } from '../components/consultation/Results'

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

function Feedback({ consultation, comments: { list, meta, loading, error, more, setList } }) {
  const [filter, setFilter] = useState('all')
  const shown = filter === 'all' ? list : list.filter((x) => x.sentiment === filter)
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Public feedback</h2>
        <div className="flex flex-wrap gap-1.5">
          {['all', 'positive', 'neutral', 'mixed', 'negative'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`chip capitalize transition-colors ${filter === f ? 'bg-ink text-white' : 'bg-white hover:bg-cream'}`}>{f}</button>
          ))}
        </div>
      </div>
      {error && <p className="mt-4 text-rose">{errorMessage(error)}</p>}
      <ul className="mt-6 space-y-4">
        <AnimatePresence initial={false}>
          {shown.map((cm) => (
            <CommentItem
              key={cm.id}
              c={cm}
              onChange={(next) => setList((l) => l.map((x) => (x.id === next.id ? next : x)))}
              onRemove={(id) => setList((l) => l.filter((x) => x.id !== id))}
            />
          ))}
        </AnimatePresence>
      </ul>
      {loading && <div className="card mt-4 h-36 animate-pulse bg-cream" />}
      {!loading && !shown.length && <p className="text-muted">{consultation.commentsCount ? 'No comments in this view.' : 'No published comments yet.'}</p>}
      {meta && meta.current_page < meta.last_page && !loading && <button onClick={more} className="btn btn-ghost mt-6 text-sm">Show more comments</button>}
    </div>
  )
}

function useComments(id) {
  const [state, setState] = useState({ list: [], meta: null, loading: true, error: null })
  const load = (page) => {
    setState((s) => ({ ...s, loading: true, error: null }))
    return commentService.list(id, { page, per_page: 20 })
  }
  const add = ({ comments, meta }) => setState((s) => ({ list: [...s.list, ...comments.filter((c) => !s.list.some((x) => x.id === c.id))], meta, loading: false, error: null }))
  const fail = (error) => setState((s) => ({ ...s, loading: false, error }))

  useEffect(() => {
    let alive = true
    setState({ list: [], meta: null, loading: true, error: null })
    load(1).then((d) => alive && add(d)).catch((e) => alive && fail(e))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return {
    ...state,
    more: () => load(state.meta.current_page + 1).then(add).catch(fail),
    setList: (change) => setState((s) => ({ ...s, list: change(s.list) })),
  }
}

export default function ConsultationDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data, loading, error, setData } = useAsync(() => consultationService.get(id), [id, user?.id])
  const comments = useComments(id)
  const { busy, notice, run } = useAction()

  if (loading) {
    return <div className="mx-auto grid max-w-7xl place-items-center px-4 py-32"><Loader2 className="animate-spin" size={36} /></div>
  }
  if (error || !data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-24 text-center">
        <p className="font-display text-2xl font-bold">{error?.response?.status === 404 ? 'Consultation not found' : errorMessage(error)}</p>
        <Link to="/consultations" className="btn btn-ghost mt-6">Back to consultations</Link>
      </div>
    )
  }

  const { consultation: c, saved, outcome, report, answeredQuestions } = data
  const canTakePart = Boolean(user) && c.acceptsComments
  const toggleSaved = async () => {
    const result = await run('save', () => consultationService.setSaved(c.id, !saved))
    if (result) setData((d) => ({ ...d, saved: result.saved }))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link to="/consultations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <ArrowLeft size={16} /> All consultations
      </Link>

      <Reveal className="relative mt-6">
        <div className="flex flex-wrap items-center gap-2">
          <Tag>{c.category}</Tag>
          <StatusBadge status={c.status} />
          {user && (
            <button onClick={toggleSaved} disabled={busy} aria-pressed={saved} className="chip bg-white hover:bg-cream">
              {saved ? <BookmarkCheck size={14} className="text-blue" /> : <Bookmark size={14} />} {saved ? 'Saved' : 'Save'}
            </button>
          )}
          <span className="text-xs text-muted" role="status">{notice.text}</span>
        </div>
        <h1 className="mt-4 max-w-4xl text-4xl leading-tight font-bold sm:text-5xl">{c.title}</h1>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-muted">
          {c.organization && <span className="flex items-center gap-1.5"><Building2 size={16} /> {c.organization}</span>}
          <span className="flex items-center gap-1.5"><CalendarDays size={16} /> {formatDate(c.startDate)} to {formatDate(c.endDate)}</span>
          <span className="flex items-center gap-1.5"><MessageSquare size={16} /> {c.commentsCount.toLocaleString()} comments</span>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="card mt-8 p-5">
        <Lifecycle status={c.status} />
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-8">
          {outcome && <Outcome outcome={outcome} />}
          {report && <ApprovedReport report={report} />}
          <Reveal className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">About this proposal</h2>
              <p className="mt-3 text-lg leading-relaxed whitespace-pre-line">{c.description}</p>
              {c.objectives && <p className="mt-4 leading-relaxed whitespace-pre-line"><b>Objectives:</b> {c.objectives}</p>}
              {c.policyText && <details className="card mt-4 p-4"><summary className="cursor-pointer font-semibold">Read the full policy text</summary><p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{c.policyText}</p></details>}
            </div>
            <PlainSummary id={c.id} />
            <Documents documents={c.documents} />
            <Questions consultation={c} canAnswer={canTakePart} />
          </Reveal>

          <CommentForm consultation={c} onCreated={(n) => comments.setList((l) => [n, ...l])} />
          <Feedback consultation={c} comments={comments} />
          <AnsweredQuestions items={answeredQuestions} />
        </div>

        <aside className="space-y-6">
          <div className="card p-5">
            <p className="font-display text-lg font-bold">Sentiment overview</p>
            <p className="mb-2 text-xs text-muted">Aggregated · AI-generated</p>
            {Object.values(c.sentiment).some(Boolean) ? <SentimentDonut sentiment={c.sentiment} /> : <p className="py-6 text-sm text-muted">No analysed feedback yet.</p>}
          </div>
          {c.topics.length > 0 && (
            <div className="card p-5">
              <p className="font-display text-lg font-bold">Main topics</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {c.topics.map((t) => <span key={t} className="chip bg-peach font-medium">{t}</span>)}
              </div>
            </div>
          )}
          {user && c.commentsCount > 0 && <AskAssistant id={c.id} />}
          {canTakePart && <SuggestionForm id={c.id} />}
          <div className="card bg-cream p-5 text-sm">
            <p className="font-display font-bold">Languages accepted</p>
            <p className="mt-1 text-muted">{c.languages.join(' · ')}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
