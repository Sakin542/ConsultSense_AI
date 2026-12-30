import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Loader2, Mic, Send, Square } from 'lucide-react'
import { commentService } from '../../services'
import { useAction } from '../../hooks'
import { useDictation } from '../../hooks/useDictation'
import { useAuth } from '../../context/AuthContext'
import { FormAlert } from '../auth/AuthShell'

function VoiceInput({ onText }) {
  const [lang, setLang] = useState('bn-BD')
  const { supported, listening, error, start, stop } = useDictation(onText)
  if (!supported) return null
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <button type="button" onClick={() => (listening ? stop() : start(lang))} className={`chip ${listening ? 'bg-tint-red text-neg' : 'bg-white hover:bg-cream'}`}>
        {listening ? <Square size={13} /> : <Mic size={13} />} {listening ? 'Stop' : 'Speak'}
      </button>
      <select value={lang} onChange={(e) => setLang(e.target.value)} disabled={listening} aria-label="Voice language" className="rounded-lg border border-line bg-white px-2 py-1 text-xs">
        <option value="bn-BD">বাংলা</option>
        <option value="en-US">English</option>
      </select>
      <span className="text-xs text-muted">{error || (listening ? 'Listening…' : 'Your browser may send the audio to its speech service.')}</span>
    </div>
  )
}

export default function CommentForm({ consultation, onCreated }) {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const [text, setText] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [consent, setConsent] = useState(false)
  const { busy, notice, run } = useAction()

  if (!consultation.acceptsComments) {
    return <div className="card bg-cream p-5 text-center text-muted">This consultation is not open for comments. You can still read the feedback below.</div>
  }
  if (!user) {
    return (
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-cream p-5">
        <p>Sign in to share your feedback. You can hide your name when you comment.</p>
        <Link to="/login" state={{ from: pathname }} className="btn btn-primary py-2">Sign in to comment</Link>
      </div>
    )
  }

  const ready = text.trim().length >= 5 && consent
  const submit = async (e) => {
    e.preventDefault()
    const created = await run('send', () => commentService.create(consultation.id, { text: text.trim(), anonymous, consent }), 'Thank you. Your comment is waiting for a moderator. We will tell you when it is published.')
    if (created) {
      onCreated(created)
      setText('')
    }
  }

  return (
    <form onSubmit={submit} className="card relative p-5">
      <label htmlFor="comment" className="label text-base">Share your feedback</label>
      <textarea id="comment" rows={4} maxLength={5000} className="input resize-y" placeholder="English, বাংলা, or both. Write freely." value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-3"><VoiceInput onText={(said) => setText((t) => `${t}${t && !t.endsWith(' ') ? ' ' : ''}${said}`)} /></div>
      <div className="mt-4 space-y-2 text-sm">
        <label className="flex cursor-pointer items-start gap-2">
          <input type="checkbox" className="mt-0.5 size-4 accent-ink" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
          Hide my name from everyone who reads this comment
        </label>
        <label className="flex cursor-pointer items-start gap-2">
          <input type="checkbox" className="mt-0.5 size-4 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          I agree that this comment is published and analysed by AI for this consultation
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button className="btn btn-primary py-2" disabled={busy || !ready}>
          {busy ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />} Submit
        </button>
        <p className="flex-1 text-xs text-muted">A person approves every comment before it is published. AI labels are checked by people.</p>
      </div>
      <div className="mt-3"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
    </form>
  )
}
