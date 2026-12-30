import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bot, Check, Download, EyeOff, Loader2, RefreshCw, RotateCcw, Search, X } from 'lucide-react'
import { commentService, manageService } from '../../services'
import { useAction, useDebounced } from '../../hooks'
import { EMOTIONS, LANGUAGES, OPINIONS, SENTIMENTS, humanize, timeAgo } from '../../lib/labels'
import { SentimentBadge, Tag } from '../../components/ui/Badges'
import { FormAlert } from '../../components/auth/AuthShell'
import { ConsultationSelect, Loaded, PageHead, Pager, Select, Tabs, useList } from '../../components/admin/Kit'

const VIEWS = {
  pending: ['To approve', { status: 'pending' }],
  flagged: ['Flagged by AI', { flagged: 1 }],
  reported: ['Reported', { reported: 1 }],
  review: ['AI review', { needs_review: 1 }],
  all: ['All comments', {}],
}
const PRIORITY_TONE = { critical: 'bg-tint-red text-neg', high: 'bg-tint-amber text-mix-text' }
const options = (values) => values.map((v) => [v, humanize(v)])

/** Asks for a reason before a decision that hides somebody's words. */
function ReasonForm({ action, onSubmit, onCancel }) {
  const [reason, setReason] = useState('')
  return (
    <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(reason.trim()) }}>
      <input autoFocus className="input min-w-60 flex-1 py-2 text-sm" aria-label="Reason" placeholder="Reason, shown to the author" value={reason} onChange={(e) => setReason(e.target.value)} />
      <button className="btn btn-dark px-4 py-1.5 text-sm" disabled={!reason.trim()}>{humanize(action)}</button>
      <button type="button" className="btn btn-ghost px-4 py-1.5 text-sm" onClick={onCancel}>Cancel</button>
    </form>
  )
}

function Decide({ status, busy, onDecide }) {
  const [asking, setAsking] = useState(null)
  if (asking) return <ReasonForm action={asking} onCancel={() => setAsking(null)} onSubmit={(reason) => { setAsking(null); onDecide(asking, reason) }} />
  return (
    <div className="flex flex-wrap gap-2">
      {['pending', 'flagged'].includes(status) && <button disabled={busy} onClick={() => onDecide('approve')} className="btn btn-dark px-3 py-1.5 text-sm"><Check size={15} /> Approve</button>}
      {['pending', 'flagged'].includes(status) && <button disabled={busy} onClick={() => setAsking('reject')} className="btn btn-ghost px-3 py-1.5 text-sm"><X size={15} /> Reject</button>}
      {status === 'approved' && <button disabled={busy} onClick={() => setAsking('hide')} className="btn btn-ghost px-3 py-1.5 text-sm"><EyeOff size={15} /> Hide</button>}
      {['rejected', 'hidden'].includes(status) && <button disabled={busy} onClick={() => onDecide('restore')} className="btn btn-ghost px-3 py-1.5 text-sm"><RotateCcw size={15} /> Restore</button>}
    </div>
  )
}

function ReviewForm({ c, busy, onSave }) {
  const [labels, setLabels] = useState({ sentiment: c.sentiment, emotion: c.emotion.toLowerCase(), opinion: c.opinion.toLowerCase(), note: '' })
  const set = (key) => (value) => setLabels((l) => ({ ...l, [key]: value }))
  return (
    <form className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-cream p-3" onSubmit={(e) => { e.preventDefault(); onSave({ ...labels, emotion: labels.emotion === 'neutral' ? null : labels.emotion, note: labels.note || null }) }}>
      <Select label="Sentiment" value={labels.sentiment} onChange={set('sentiment')} options={options(SENTIMENTS)} />
      <Select label="Emotion" value={labels.emotion} onChange={set('emotion')} options={[['neutral', 'No emotion'], ...options(EMOTIONS)]} />
      <Select label="Opinion" value={labels.opinion} onChange={set('opinion')} options={options(OPINIONS)} />
      <input className="input min-w-48 flex-1 py-2 text-sm" aria-label="Note" placeholder="Note (optional)" value={labels.note} onChange={(e) => set('note')(e.target.value)} />
      <button className="btn btn-dark px-4 py-1.5 text-sm" disabled={busy}><Check size={15} /> Confirm labels</button>
    </form>
  )
}

function ReplyForm({ c, run, busy }) {
  const [text, setText] = useState('')
  const [notice, setNotice] = useState('')
  const draft = async () => {
    const result = await run('draft', () => manageService.draftReply(c.id), '')
    if (!result) return
    setText(result.reply)
    setNotice([result.needs_official_answer && 'The policy text does not answer this. Check the reply carefully.', result.notice].filter(Boolean).join(' '))
  }
  const send = async (e) => {
    e.preventDefault()
    if (await run('reply', () => commentService.reply(c.id, text.trim()), 'Reply published.')) setText('')
  }
  return (
    <form onSubmit={send} className="mt-3 space-y-2">
      <textarea className="input" rows={3} aria-label="Official reply" placeholder="Official reply" value={text} onChange={(e) => setText(e.target.value)} />
      {notice && <p className="text-xs text-muted">{notice}</p>}
      <div className="flex gap-2">
        <button type="button" className="btn btn-ghost px-3 py-1.5 text-sm" onClick={draft} disabled={busy}>{busy === 'draft' ? <Loader2 size={15} className="animate-spin" /> : <Bot size={15} />} Draft with AI</button>
        <button className="btn btn-dark px-3 py-1.5 text-sm" disabled={busy || text.trim().length < 2}>Publish reply</button>
      </div>
    </form>
  )
}

function AiDetails({ c }) {
  const d = c.details
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-muted">Why the AI chose these labels</summary>
      <div className="mt-2 space-y-2 rounded-xl bg-cream p-3">
        <ul className="list-inside list-disc">{d.explanation?.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        {d.aspects?.length > 0 && <p><b>Aspects:</b> {d.aspects.map((a) => `${a.aspect} (${a.sentiment})`).join(', ')}</p>}
        {d.review_reasons?.length > 0 && <p><b>Needs a person because:</b> {d.review_reasons.join(', ')}</p>}
        {c.priority && <p><b>Priority {c.priority} ({c.priorityScore}):</b> {d.priority?.reasons?.join(', ') || 'no special reason'}</p>}
      </div>
    </details>
  )
}

function Row({ c, view, onChanged }) {
  const [reply, setReply] = useState(false)
  const { busy, notice, run } = useAction()
  const act = async (key, action, text) => {
    if (await run(key, action, text)) onChanged()
  }
  const flags = c.details?.moderation?.flags ?? []
  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-semibold">#{c.id} {c.author}</span>
        <span className="text-muted">{c.consultation} · {timeAgo(c.createdAt)} · {c.language}</span>
        <Tag className="ml-auto">{humanize(c.status)}</Tag>
        {PRIORITY_TONE[c.priority] && <span className={`chip border-transparent ${PRIORITY_TONE[c.priority]}`}>{humanize(c.priority)} priority</span>}
      </div>
      <p className="mt-2 leading-relaxed whitespace-pre-line">{c.text}</p>
      {c.sentiment ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <SentimentBadge value={c.sentiment} confidence={c.review === 'human' ? null : c.confidence} /> <Tag>{c.opinion}</Tag> <Tag>{c.emotion}</Tag>
          {c.topics.map((t) => <span key={t.id} className="chip bg-white">{t.name}</span>)}
          {c.review === 'human' && <Tag>Checked by a person</Tag>}
        </div>
      ) : <p className="mt-2 text-sm text-muted">Not analysed yet.</p>}
      {flags.map((f) => <p key={f.type} className="mt-2 text-sm text-neg">AI flag: {humanize(f.type)} ({Math.round(f.score * 100)}%). {f.evidence}</p>)}
      {c.reports.map((r) => (
        <div key={r.id} className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-tint-red p-2 text-sm">
          Reported: {humanize(r.reason)}{r.description && `, “${r.description}”`}
          <button className="ml-auto underline" disabled={busy} onClick={() => act('report', () => manageService.resolveReport(r.id, 'resolved'))}>Resolve</button>
          <button className="underline" disabled={busy} onClick={() => act('report', () => manageService.resolveReport(r.id, 'dismissed'))}>Dismiss</button>
        </div>
      ))}
      {c.details && <AiDetails c={c} />}
      {view === 'review' && c.sentiment && <ReviewForm c={c} busy={busy} onSave={(labels) => act('review', () => manageService.reviewAi(c.id, labels))} />}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Decide status={c.status} busy={busy} onDecide={(action, reason) => act('decide', () => manageService.moderate(c.id, action, reason))} />
        {c.status === 'approved' && <button className="btn btn-ghost px-3 py-1.5 text-sm" onClick={() => setReply((v) => !v)}>Reply</button>}
        <button className="btn btn-ghost px-3 py-1.5 text-sm" disabled={busy} onClick={() => run('again', () => manageService.reanalyze(c.id))}><RefreshCw size={14} /> Analyse again</button>
      </div>
      {reply && <ReplyForm c={c} run={run} busy={busy} />}
      {c.moderation.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">History ({c.moderation.length})</summary>
          <ul className="mt-1 text-muted">{c.moderation.map((m) => <li key={m.id}>{timeAgo(m.at)}: {humanize(m.action)} by {m.source === 'ai' ? 'AI' : 'a moderator'}{m.reason && `, ${m.reason}`}</li>)}</ul>
        </details>
      )}
      <div className="mt-2"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
    </li>
  )
}

function Replies() {
  const list = useList(manageService.replies, { status: 'pending' })
  const { busy, notice, run } = useAction()
  const decide = (r) => async (action, reason) => {
    if (await run(r.id, () => manageService.moderateReply(r.id, action, reason))) list.reload()
  }
  return (
    <>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <Loaded state={list} isEmpty={(d) => !d.replies.length} empty="No replies are waiting.">
        {(d) => (
          <ul className="space-y-3">
            {d.replies.map((r) => <li key={r.id} className="card p-4"><p className="text-sm text-muted">{r.author} on comment #{r.commentId} · {timeAgo(r.createdAt)}</p><p className="my-2">{r.text}</p><Decide status={r.status} busy={busy} onDecide={decide(r)} /></li>)}
            <Pager meta={d.meta} onPage={list.setPage} />
          </ul>
        )}
      </Loaded>
    </>
  )
}

export default function AdminComments() {
  const [params, setParams] = useSearchParams()
  const view = VIEWS[params.get('view')] || params.get('view') === 'replies' ? params.get('view') : 'pending'
  const [filters, setFilters] = useState({ search: '', consultation_id: '', sentiment: '', emotion: '', opinion: '', language: '', priority: '', from: '', to: '', sort: 'newest' })
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))
  const query = { ...useDebounced(filters), ...VIEWS[view]?.[1] }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title="Comments" sub="Approve comments, check what the AI flagged, and correct its labels. The AI never rejects a comment.">
        <a className="btn btn-ghost text-sm" href={manageService.exportUrl({ ...query, sort: '', format: 'csv' })}><Download size={16} /> CSV</a>
        <a className="btn btn-ghost text-sm" href={manageService.exportUrl({ ...query, sort: '', format: 'json' })}><Download size={16} /> JSON</a>
      </PageHead>
      <Tabs value={view} onChange={(v) => setParams({ view: v })} tabs={[...Object.entries(VIEWS).map(([k, [label]]) => [k, label]), ['replies', 'Replies']]} />
      {view === 'replies' ? <Replies /> : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <label className="relative min-w-60 flex-1"><Search size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" /><input className="input py-2 pl-10 text-sm" aria-label="Search comments" placeholder="Search comments…" value={filters.search} onChange={(e) => set('search')(e.target.value)} /></label>
            <ConsultationSelect value={filters.consultation_id} onChange={set('consultation_id')} />
            <Select label="Sentiment" all="Any sentiment" value={filters.sentiment} onChange={set('sentiment')} options={options(SENTIMENTS)} />
            <Select label="Emotion" all="Any emotion" value={filters.emotion} onChange={set('emotion')} options={options(EMOTIONS)} />
            <Select label="Opinion" all="Any opinion" value={filters.opinion} onChange={set('opinion')} options={options(OPINIONS)} />
            <Select label="Language" all="Any language" value={filters.language} onChange={set('language')} options={Object.entries(LANGUAGES)} />
            <Select label="Priority" all="Any priority" value={filters.priority} onChange={set('priority')} options={options(['critical', 'high', 'normal', 'low'])} />
            <input type="date" className="input w-auto py-2 text-sm" aria-label="From" value={filters.from} onChange={(e) => set('from')(e.target.value)} />
            <input type="date" className="input w-auto py-2 text-sm" aria-label="To" value={filters.to} onChange={(e) => set('to')(e.target.value)} />
            <Select label="Order" value={filters.sort} onChange={set('sort')} options={[['newest', 'Newest first'], ['priority', 'Priority first']]} />
          </div>
          <CommentList key={view} view={view} query={query} />
        </>
      )}
    </div>
  )
}

function CommentList({ view, query }) {
  const list = useList(manageService.comments, query)
  return (
    <Loaded state={list} isEmpty={(d) => !d.comments.length} empty="Nothing here. Well done.">
      {(d) => (
        <>
          <ul className="space-y-3">{d.comments.map((c) => <Row key={c.id} c={c} view={view} onChanged={list.reload} />)}</ul>
          <Pager meta={d.meta} onPage={list.setPage} />
        </>
      )}
    </Loaded>
  )
}
