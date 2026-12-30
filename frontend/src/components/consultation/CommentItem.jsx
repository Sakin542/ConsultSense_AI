import { useState } from 'react'
import { motion } from 'framer-motion'
import { EyeOff, Flag, Landmark, Languages, Loader2, Pencil, Reply, Trash2 } from 'lucide-react'
import { commentService } from '../../services'
import { useAction } from '../../hooks'
import { useAuth } from '../../context/AuthContext'
import { REPORT_REASONS, humanize, timeAgo } from '../../lib/labels'
import { FormAlert } from '../auth/AuthShell'
import { ProvenanceBadge, SentimentBadge, Tag } from '../ui/Badges'

const STATUS_NOTE = {
  pending: 'Waiting for a moderator. Only you can see this comment.',
  rejected: 'Not published. Only you can see this comment.',
  hidden: 'Hidden by a moderator. Only you can see this comment.',
  flagged: 'Being checked by a moderator. Only you can see this comment.',
}

function Tool({ icon: Icon, children, ...props }) {
  return <button type="button" className="flex items-center gap-1.5 hover:text-ink" {...props}><Icon size={15} /> {children}</button>
}

/** One published comment, or the reader's own comment in any state. */
export default function CommentItem({ c, onChange, onRemove, showConsultation = false }) {
  const { user } = useAuth()
  const [open, setOpen] = useState(null) // 'reply' | 'report' | 'edit' | 'delete'
  const [draft, setDraft] = useState('')
  const [reason, setReason] = useState(REPORT_REASONS[0])
  const [translation, setTranslation] = useState(null)
  const { busy, notice, run } = useAction()

  const toggle = (panel, text = '') => {
    setDraft(text)
    setOpen(open === panel ? null : panel)
  }
  const send = async (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (open === 'reply') {
      const done = await run('send', () => commentService.reply(c.id, text), user.role === 'admin' ? 'Reply published.' : 'Reply sent. It appears after a moderator approves it.')
      if (done) onChange({ ...c, thread: [...(c.thread ?? []), done.reply], replies: c.replies + 1 })
      if (done) setOpen(null)
    } else if (open === 'report') {
      if (await run('send', () => commentService.report(c.id, reason, text), 'Thank you. A moderator will look at it.')) setOpen(null)
    } else if (open === 'edit') {
      const done = await run('send', () => commentService.update(c.id, text), 'Saved. A moderator checks the new text before it is published.')
      if (done) onChange({ ...c, text, status: 'pending', sentiment: null })
      if (done) setOpen(null)
    } else if (await run('send', () => commentService.remove(c.id))) {
      onRemove(c.id)
    }
  }
  const translate = async () => {
    if (translation) return setTranslation(null)
    const done = await run('translate', () => commentService.translate(c.id, c.language === 'Bengali' ? 'en' : 'bn'), '')
    if (done) setTranslation(done.text)
  }
  const removeReply = async (id) => {
    if (await run(`reply-${id}`, () => commentService.removeReply(id), 'Reply deleted.')) {
      onChange({ ...c, thread: c.thread.filter((r) => r.id !== id), replies: c.replies - 1 })
    }
  }

  return (
    <motion.li layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-9 place-items-center rounded-full border border-line bg-peach font-display font-bold">
          {c.anonymous ? <EyeOff size={15} /> : c.author[0]}
        </span>
        <span className="font-semibold">{c.author}{c.mine && <span className="font-normal text-muted"> (you)</span>}</span>
        <span className="text-sm text-muted">· {timeAgo(c.createdAt)}</span>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted"><Languages size={13} /> {c.language}</span>
      </div>
      {showConsultation && <p className="mt-2 text-sm font-semibold text-blue">{c.consultation}</p>}
      <p className="mt-3 leading-relaxed whitespace-pre-line">{c.text}</p>
      {translation && <p className="mt-2 border-l-2 border-blue/40 pl-3 text-sm leading-relaxed">{translation} <span className="text-xs text-muted">Machine translation</span></p>}
      {STATUS_NOTE[c.status] && <p className="mt-3 rounded-lg bg-tint-amber px-3 py-2 text-sm text-mix-text">{STATUS_NOTE[c.status]}</p>}

      {c.sentiment && (
        <div className="mt-4 flex flex-wrap gap-2">
          <SentimentBadge value={c.sentiment} confidence={c.review === 'human' ? null : c.confidence} />
          <Tag>{c.opinion}</Tag>
          {c.emotion !== 'Neutral' && <Tag>{c.emotion}</Tag>}
          <ProvenanceBadge kind={c.review === 'human' ? 'human' : 'ai'} />
        </div>
      )}

      {c.thread?.length > 0 && (
        <ul className="mt-4 space-y-3 border-l-2 border-line pl-4">
          {c.thread.map((r) => (
            <li key={r.id} className={`rounded-lg p-3 text-sm ${r.official ? 'bg-tint-blue' : 'bg-cream'}`}>
              <p className="flex items-center gap-1.5 font-semibold">
                {r.official && <Landmark size={14} />} {r.author}
                <span className="font-normal text-muted">· {timeAgo(r.createdAt)}{r.status !== 'approved' && ' · waiting for a moderator'}</span>
                {r.mine && (
                  <button type="button" onClick={() => removeReply(r.id)} disabled={busy === `reply-${r.id}`} aria-label="Delete your reply" className="ml-auto text-muted hover:text-neg"><Trash2 size={14} /></button>
                )}
              </p>
              <p className="mt-1 whitespace-pre-line">{r.text}</p>
            </li>
          ))}
        </ul>
      )}

      {user && (
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-3 text-sm text-muted">
          {c.status === 'approved' && <Tool icon={Reply} onClick={() => toggle('reply')}>Reply</Tool>}
          {c.status === 'approved' && <Tool icon={busy === 'translate' ? Loader2 : Languages} onClick={translate} disabled={busy === 'translate'}>{translation ? 'Hide translation' : 'Translate'}</Tool>}
          {c.mine ? (
            <>
              <Tool icon={Pencil} onClick={() => toggle('edit', c.text)}>Edit</Tool>
              <Tool icon={Trash2} onClick={() => toggle('delete')}>Delete</Tool>
            </>
          ) : (
            <Tool icon={Flag} onClick={() => toggle('report')}>Report</Tool>
          )}
        </div>
      )}

      {open && (
        <form onSubmit={send} className="mt-3 space-y-2">
          {open === 'report' && (
            <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason" className="input">
              {REPORT_REASONS.map((r) => <option key={r} value={r}>{humanize(r)}</option>)}
            </select>
          )}
          {open === 'delete' ? (
            <p className="text-sm">Delete this comment? This cannot be undone.</p>
          ) : (
            <textarea rows={3} maxLength={open === 'report' ? 1000 : 5000} className="input" aria-label={humanize(open)} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={open === 'report' ? 'Anything the moderator should know (optional)' : 'Write here…'} />
          )}
          <div className="flex gap-2">
            <button className="btn btn-dark px-4 py-1.5 text-sm" disabled={busy || (['reply', 'edit'].includes(open) && draft.trim().length < 2)}>{open === 'edit' ? 'Save' : humanize(open)}</button>
            <button type="button" className="btn btn-ghost px-4 py-1.5 text-sm" onClick={() => setOpen(null)}>Cancel</button>
          </div>
        </form>
      )}
      <div className="mt-2"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
    </motion.li>
  )
}
