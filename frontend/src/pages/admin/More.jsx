// Questions and suggestions, alerts, AI models, and system pages.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, BellRing, BrainCircuit, Gauge, Loader2, RefreshCw, ScrollText, UserCheck } from 'lucide-react'
import { manageService } from '../../services'
import { useAction, useAsync, useDebounced } from '../../hooks'
import { LANGUAGES, formatDate, humanize, timeAgo } from '../../lib/labels'
import { Panel } from '../../components/dashboard/Widgets'
import { FormAlert } from '../../components/auth/AuthShell'
import { Loaded, PageHead, Pager, Select, Tabs, useList } from '../../components/admin/Kit'

const percent = (v) => `${Math.round(v * 100)}%`

function QuestionRow({ q, onDone }) {
  const [answer, setAnswer] = useState('')
  const { busy, notice, run } = useAction()
  const submit = async (e) => {
    e.preventDefault()
    if (await run('answer', () => manageService.answerQuestion(q.id, answer.trim()))) onDone()
  }
  return (
    <li className="card p-4">
      <p className="text-sm text-muted">{q.consultation?.title}</p>
      <p className="mt-1 font-semibold">{q.content}</p>
      {q.status === 'answered' ? <p className="mt-2 rounded-lg bg-tint-blue p-3 text-sm whitespace-pre-line">{q.answer}</p> : (
        <form onSubmit={submit} className="mt-3 flex flex-wrap gap-2">
          <textarea rows={2} className="input min-w-60 flex-1" aria-label="Answer" placeholder="Public answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <button className="btn btn-dark self-end px-4 py-1.5 text-sm" disabled={busy || answer.trim().length < 2}>Publish answer</button>
        </form>
      )}
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
    </li>
  )
}

function Questions() {
  const [status, setStatus] = useState('open')
  const list = useList(manageService.questions, { status })
  return (
    <>
      <div className="mb-4"><Select label="Status" value={status} onChange={setStatus} all="All" options={[['open', 'Open'], ['answered', 'Answered']]} /></div>
      <Loaded state={list} isEmpty={(d) => !d.questions.length} empty="No questions here.">
        {(d) => <><ul className="space-y-3">{d.questions.map((q) => <QuestionRow key={q.id} q={q} onDone={list.reload} />)}</ul><Pager meta={d.meta} onPage={list.setPage} /></>}
      </Loaded>
    </>
  )
}

function Suggestions() {
  const [status, setStatus] = useState('pending')
  const list = useList(manageService.suggestions, { status })
  const { busy, notice, run } = useAction()
  const review = async (id, next) => {
    if (await run(id, () => manageService.reviewSuggestion(id, next))) list.reload()
  }
  return (
    <>
      <div className="mb-4"><Select label="Status" value={status} onChange={setStatus} all="All" options={['pending', 'reviewed', 'accepted', 'rejected'].map((s) => [s, humanize(s)])} /></div>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <Loaded state={list} isEmpty={(d) => !d.suggestions.length} empty="No suggestions here.">
        {(d) => (
          <>
            <ul className="space-y-3">
              {d.suggestions.map((s) => (
                <li key={s.id} className="card flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-60 flex-1"><p className="text-sm text-muted">{s.consultation?.title} · {s.source === 'ai' ? 'found by AI in a comment' : 'sent by a citizen'}</p><p className="mt-1">{s.content}</p></div>
                  {['accepted', 'rejected'].map((next) => s.status !== next && <button key={next} disabled={busy} onClick={() => review(s.id, next)} className={`btn px-3 py-1.5 text-sm ${next === 'accepted' ? 'btn-dark' : 'btn-ghost'}`}>{next === 'accepted' ? 'Accept' : 'Decline'}</button>)}
                </li>
              ))}
            </ul>
            <Pager meta={d.meta} onPage={list.setPage} />
          </>
        )}
      </Loaded>
    </>
  )
}

export function AdminQuestions() {
  const [tab, setTab] = useState('questions')
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="Questions and ideas" sub="Questions the AI found in comments, and suggestions from citizens. Accepted suggestions are listed on the transparency page." />
      <Tabs value={tab} onChange={setTab} tabs={[['questions', 'Questions'], ['suggestions', 'Suggestions']]} />
      {tab === 'questions' ? <Questions /> : <Suggestions />}
    </div>
  )
}

const SEVERITY = { critical: 'bg-tint-red text-neg', serious: 'bg-tint-red text-neg', warning: 'bg-tint-amber text-mix-text', info: 'bg-tint-blue' }

export function AdminAlerts() {
  const [status, setStatus] = useState('open')
  const list = useList(manageService.alerts, { status })
  const { busy, notice, run } = useAction()
  const acknowledge = async (id) => {
    if (await run(id, () => manageService.acknowledgeAlert(id))) list.reload()
  }
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="Alerts" sub="Urgent comments, sudden changes and new topics. Checked every hour."><Select label="Status" value={status} onChange={setStatus} all="All" options={[['open', 'Open']]} /></PageHead>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <Loaded state={list} isEmpty={(d) => !d.alerts.length} empty="No alerts.">
        {(d) => (
          <>
            <ul className="space-y-3">
              {d.alerts.map((a) => (
                <li key={a.id} className="card flex flex-wrap items-start gap-3 p-4">
                  <BellRing size={18} className="mt-1" />
                  <div className="min-w-60 flex-1">
                    <p className="font-semibold">{a.title} <span className={`chip border-transparent ${SEVERITY[a.severity] ?? ''}`}>{humanize(a.severity)}</span></p>
                    <p className="text-sm">{a.detail}</p>
                    <p className="mt-1 text-xs text-muted">{a.consultation?.title} · {timeAgo(a.created_at)}{a.comment_id && ` · comment #${a.comment_id}`}</p>
                  </div>
                  {a.acknowledged_at ? <span className="text-sm text-muted">Handled</span> : <button disabled={busy} onClick={() => acknowledge(a.id)} className="btn btn-ghost px-3 py-1.5 text-sm">Mark as handled</button>}
                </li>
              ))}
            </ul>
            <Pager meta={d.meta} onPage={list.setPage} />
          </>
        )}
      </Loaded>
    </div>
  )
}

function ModelTable({ metrics }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-xl text-left text-sm">
        <thead className="text-xs text-muted uppercase"><tr>{['Model', 'Accuracy', 'Precision', 'Recall', 'F1', 'Gap between languages'].map((h) => <th key={h} className="pb-2 pr-4">{h}</th>)}</tr></thead>
        <tbody>
          {metrics.results.map((r) => (
            <tr key={r.model} className="border-t border-line"><td className="py-2.5 pr-4 font-semibold">{humanize(r.model)}</td>{['accuracy', 'precision', 'recall', 'f1'].map((k) => <td key={k} className="pr-4 tabular-nums">{percent(r[k])}</td>)}<td className="tabular-nums">{r.language_gap == null ? 'Unknown' : percent(r.language_gap)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Confusion({ labels, result }) {
  return (
    <table className="text-sm" aria-label={`Confusion matrix for ${result.model}`}>
      <thead><tr><th className="p-2 text-left text-xs text-muted">Person said ↓ Model said →</th>{labels.map((l) => <th key={l} className="p-2 capitalize">{l}</th>)}</tr></thead>
      <tbody>
        {result.confusion_matrix.map((row, i) => <tr key={labels[i]}><th className="p-2 text-left capitalize">{labels[i]}</th>{row.map((n, j) => <td key={labels[j]} className={`p-2 text-center tabular-nums ${i === j ? 'bg-tint-green font-bold' : n ? 'bg-tint-red' : ''}`}>{n}</td>)}</tr>)}
      </tbody>
    </table>
  )
}

export function AdminModels() {
  const state = useAsync(() => manageService.models(), [])
  const { busy, notice, run } = useAction()
  const retrain = async () => {
    if (await run('train', () => manageService.retrain())) state.reload()
  }
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="AI models" sub="How well the sentiment models do, and how often people agree with them.">
        <button onClick={retrain} disabled={busy} className="btn btn-dark text-sm">{busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} Train with reviewer corrections</button>
      </PageHead>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <Loaded state={state}>
        {({ version, metrics, human }) => {
          const best = [...metrics.results].sort((a, b) => b.f1 - a.f1)[0]
          return (
            <div className="space-y-6">
              <Panel icon={UserCheck} title="Agreement with reviewers">
                {human.reviewed ? (
                  <><p className="text-2xl font-extrabold">{percent(human.agreed / human.reviewed)}</p><p className="text-sm text-muted">{human.agreed} of {human.reviewed} reviewed comments kept the AI&apos;s sentiment. Reviewers mostly see uncertain comments, so this is lower than the overall rate.</p>
                    <ul className="mt-3 text-sm">{Object.entries(human.byLanguage).map(([k, v]) => <li key={k}>{LANGUAGES[k] ?? k}: {v.agreed} of {v.reviewed}</li>)}</ul></>
                ) : <p className="text-sm text-muted">Nobody has reviewed a comment yet. <Link className="text-blue underline" to="/admin/comments?view=review">Start reviewing</Link></p>}
              </Panel>
              <Panel icon={BrainCircuit} title={`Trained models · ${version}`}>
                <p className="mb-4 text-sm text-muted">Tested on {metrics.size} labelled comments, trained {formatDate(metrics.trained_at)}. {metrics.note}</p>
                <ModelTable metrics={metrics} />
              </Panel>
              <Panel icon={Gauge} title={`Mistakes of the best model · ${humanize(best.model)}`}><div className="overflow-x-auto"><Confusion labels={metrics.labels} result={best} /></div></Panel>
            </div>
          )
        }}
      </Loaded>
    </div>
  )
}

export function AdminSystem() {
  const system = useAsync(() => manageService.system(), [])
  const [action, setAction] = useState('')
  const logs = useList(manageService.auditLogs, { action: useDebounced(action) })
  return (
    <div className="mx-auto max-w-5xl">
      <PageHead title="System and audit" />
      <Loaded state={system}>
        {(s) => (
          <div className="mb-6 grid gap-6 md:grid-cols-2">
            <Panel icon={Activity} title="Services"><ul className="space-y-2 text-sm">{Object.entries(s.services).map(([k, v]) => { const ok = ['up', 'ok'].includes(v); return <li key={k} className="flex justify-between capitalize">{k === 'ai' ? 'AI service' : k}<span className={`chip border-transparent ${ok ? 'bg-tint-green text-pos' : 'bg-tint-red text-neg'}`}>{ok ? 'Up' : v}</span></li> })}</ul></Panel>
            <Panel icon={Gauge} title="AI work, last 24 hours">
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                {[['Comments analysed', s.ai24h.completed], ['Failed', s.ai24h.failed], ['Average time', `${s.ai24h.averageMs} ms`], ['Waiting in the AI queue', s.queues?.ai ?? 'Unknown'], ['Failed jobs in total', s.failedJobs]].map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="text-right font-semibold tabular-nums">{v}</dd></div>)}
              </dl>
            </Panel>
          </div>
        )}
      </Loaded>
      <Panel icon={ScrollText} title="Audit log">
        <input className="input mb-3 max-w-xs py-2 text-sm" aria-label="Filter by action" placeholder="Filter, for example consultation" value={action} onChange={(e) => setAction(e.target.value)} />
        <Loaded state={logs} isEmpty={(d) => !d.logs.length} empty="No entries.">
          {(d) => (
            <>
              <div className="overflow-x-auto"><table className="w-full min-w-xl text-left text-sm"><tbody>{d.logs.map((l) => <tr key={l.id} className="border-t border-line align-top"><td className="py-2 pr-3 whitespace-nowrap text-muted">{new Date(l.at).toLocaleString()}</td><td className="pr-3">{l.user ?? 'System'}</td><td className="pr-3 font-mono text-xs">{l.action}</td><td className="pr-3">{l.entity}</td><td className="text-muted">{l.description}</td></tr>)}</tbody></table></div>
              <Pager meta={d.meta} onPage={logs.setPage} />
            </>
          )}
        </Loaded>
      </Panel>
    </div>
  )
}
