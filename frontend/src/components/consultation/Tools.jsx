// Citizen tools on a consultation page: plain summary, assistant, questions and suggestions.
import { useState } from 'react'
import { Bot, FileDown, Loader2, Sparkles, Volume2 } from 'lucide-react'
import { consultationService } from '../../services'
import { useAction } from '../../hooks'
import { canReadAloud, readAloud } from '../../hooks/useDictation'
import { FormAlert } from '../auth/AuthShell'
import { ProvenanceBadge, SentimentBadge } from '../ui/Badges'

export function PlainSummary({ id }) {
  const [summary, setSummary] = useState(null)
  const [lang, setLang] = useState('bn')
  const { busy, notice, run } = useAction()
  const load = async () => {
    const result = await run('load', () => consultationService.plainSummary(id), '')
    if (result) {
      setSummary(result)
      if (!result.bengali) setLang('en')
    }
  }
  const text = summary && (lang === 'bn' ? summary.bengali : summary.english)

  return (
    <div className="card bg-tint-blue/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-lg font-bold"><Sparkles size={18} /> In plain words</p>
        {!summary && <button onClick={load} disabled={busy} className="btn btn-dark px-4 py-1.5 text-sm">{busy && <Loader2 size={15} className="animate-spin" />} Explain simply</button>}
        {summary?.bengali && (
          <div className="flex gap-1.5">
            {[['bn', 'বাংলা'], ['en', 'English']].map(([key, label]) => (
              <button key={key} onClick={() => setLang(key)} className={`chip ${lang === key ? 'bg-ink text-white' : 'bg-white'}`}>{label}</button>
            ))}
          </div>
        )}
      </div>
      {!summary && <p className="mt-1 text-sm text-muted">A short AI explanation of the proposal.</p>}
      {summary && (
        <div className="mt-3 space-y-3">
          <p className="leading-relaxed" lang={lang}>{text}</p>
          {[['Who is affected', summary.who_is_affected], ['What changes', summary.what_changes]].map(([label, items]) => items?.length > 0 && (
            <div key={label}>
              <p className="font-semibold">{label}</p>
              <ul className="list-inside list-disc text-sm">{items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
          {summary.notice && <p className="text-xs text-muted">{summary.notice}</p>}
          <div className="flex items-center gap-3">
            <ProvenanceBadge kind="ai" />
            {canReadAloud && <button onClick={() => readAloud(text, lang === 'bn' ? 'bn-BD' : 'en-US')} className="flex items-center gap-1.5 text-sm hover:underline"><Volume2 size={15} /> Read aloud or stop</button>}
          </div>
        </div>
      )}
      <div className="mt-2"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
    </div>
  )
}

export function Documents({ documents }) {
  if (!documents.length) return null
  return (
    <div>
      <h3 className="text-xl font-bold">Documents</h3>
      <ul className="mt-3 space-y-2">
        {documents.map((d) => (
          <li key={d.id}>
            <a href={consultationService.documentUrl(d)} className="card flex items-center gap-3 p-3 text-sm hover:bg-cream">
              <FileDown size={18} className="text-blue" /> <span className="font-semibold">{d.name}</span>
              <span className="ml-auto text-muted">{Math.max(1, Math.round(d.size / 1024))} KB</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function AskAssistant({ id }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState(null)
  const { busy, notice, run } = useAction()
  const ask = async (e) => {
    e.preventDefault()
    const result = await run('ask', () => consultationService.ask(id, question.trim()), '')
    if (result) setAnswer(result)
  }
  return (
    <div className="card p-5">
      <p className="flex items-center gap-2 font-display text-lg font-bold"><Bot size={18} /> Ask about the feedback</p>
      <p className="text-xs text-muted">Answers use only published comments and show which ones.</p>
      <form onSubmit={ask} className="mt-3 space-y-2">
        <input className="input" aria-label="Your question" maxLength={500} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="What do people say about fares?" />
        <button className="btn btn-dark px-4 py-1.5 text-sm" disabled={busy || question.trim().length < 3}>{busy && <Loader2 size={15} className="animate-spin" />} Ask</button>
      </form>
      {answer && (
        <div className="mt-4 space-y-3 text-sm" aria-live="polite">
          <p className="leading-relaxed whitespace-pre-line">{answer.answer}</p>
          {answer.citations.map((c) => (
            <blockquote key={c.id} className="rounded-lg bg-cream p-3">
              <p className="mb-1 text-xs font-semibold text-muted">Comment #{c.id}</p>
              “{c.text}” {c.sentiment && <span className="mt-1 block"><SentimentBadge value={c.sentiment} /></span>}
            </blockquote>
          ))}
          {answer.notice && <p className="text-xs text-muted">{answer.notice}</p>}
          <ProvenanceBadge kind="ai" />
        </div>
      )}
      <div className="mt-2"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
    </div>
  )
}

function QuestionInput({ q, value, onChange }) {
  const name = `question-${q.id}`
  const radio = (options) => (
    <div className="flex flex-wrap gap-2">
      {options.map(([label, option]) => (
        <label key={label} className={`chip cursor-pointer px-3 py-1.5 ${value === option ? 'bg-ink text-white' : 'bg-white hover:bg-cream'}`}>
          <input type="radio" name={name} className="sr-only" checked={value === option} onChange={() => onChange(option)} /> {label}
        </label>
      ))}
    </div>
  )
  switch (q.type) {
    case 'yes_no':
      return radio([['Yes', true], ['No', false]])
    case 'rating':
      return radio([1, 2, 3, 4, 5].map((n) => [`${n}`, n]))
    case 'single_choice':
      return radio(q.options.map((o) => [o, o]))
    case 'multiple_choice':
      return (
        <div className="space-y-1.5">
          {q.options.map((o) => (
            <label key={o} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-ink" checked={value?.includes(o) ?? false} onChange={(e) => onChange(e.target.checked ? [...(value ?? []), o] : value.filter((x) => x !== o))} /> {o}
            </label>
          ))}
        </div>
      )
    default:
      return <textarea className="input" rows={q.type === 'textarea' ? 3 : 1} maxLength={5000} aria-label={q.text} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
  }
}

export function Questions({ consultation: c, canAnswer }) {
  const [answers, setAnswers] = useState({})
  const { busy, notice, run } = useAction()
  if (!c.questions.length) return null
  const given = Object.entries(answers).filter(([, v]) => v !== '' && !(Array.isArray(v) && !v.length))
  const submit = (e) => {
    e.preventDefault()
    run('save', () => consultationService.answer(c.id, given.map(([id, answer]) => ({ question_id: Number(id), answer }))))
  }
  return (
    <form onSubmit={submit}>
      <h3 className="text-xl font-bold">Consultation questions</h3>
      <ol className="mt-4 space-y-5">
        {c.questions.map((q, i) => (
          <li key={q.id} className="flex gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-gold font-display text-sm font-bold">{i + 1}</span>
            <div className="min-w-0 flex-1 space-y-2 pt-1">
              <p>{q.text}{q.required && <span className="text-neg" title="Required"> *</span>}</p>
              {canAnswer && <QuestionInput q={q} value={answers[q.id]} onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))} />}
            </div>
          </li>
        ))}
      </ol>
      {canAnswer && (
        <div className="mt-5 space-y-3">
          <button className="btn btn-dark py-2 text-sm" disabled={busy || !given.length}>{busy && <Loader2 size={15} className="animate-spin" />} Send answers</button>
          <FormAlert type={notice.type}>{notice.text}</FormAlert>
        </div>
      )}
    </form>
  )
}

export function SuggestionForm({ id }) {
  const [text, setText] = useState('')
  const { busy, notice, run } = useAction()
  const submit = async (e) => {
    e.preventDefault()
    if (await run('send', () => consultationService.suggest(id, text.trim()))) setText('')
  }
  return (
    <form onSubmit={submit} className="card p-5">
      <p className="font-display text-lg font-bold">Suggest an improvement</p>
      <p className="text-xs text-muted">Goes to the consultation team. It is not published as a comment.</p>
      <textarea rows={3} maxLength={2000} className="input mt-3" aria-label="Your suggestion" value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-dark mt-2 px-4 py-1.5 text-sm" disabled={busy || text.trim().length < 5}>Send suggestion</button>
      <div className="mt-2"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
    </form>
  )
}
