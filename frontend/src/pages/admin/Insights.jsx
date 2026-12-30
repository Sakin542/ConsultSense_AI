import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, FileText, HelpCircle, Lightbulb, Loader2, Printer, Scale, Split } from 'lucide-react'
import { manageService } from '../../services'
import { useAction, useAsync } from '../../hooks'
import { formatDate, humanize } from '../../lib/labels'
import SentimentBar from '../../components/SentimentBar'
import { Panel } from '../../components/dashboard/Widgets'
import { FormAlert } from '../../components/auth/AuthShell'
import { ReportSections } from '../../components/consultation/Results'
import { ProvenanceBadge } from '../../components/ui/Badges'
import { Loaded, PageHead } from '../../components/admin/Kit'

const Ids = ({ ids }) => ids?.length > 0 && <span className="text-xs text-muted"> ({ids.slice(0, 8).map((id) => `#${id}`).join(', ')}{ids.length > 8 && '…'})</span>

function Items({ icon, title, items, empty }) {
  return (
    <Panel icon={icon} title={title}>
      {items.length ? <ul className="space-y-2 text-sm">{items.map((i) => <li key={i.text}>{i.text} <b>×{i.count}</b><Ids ids={i.comment_ids} /></li>)}</ul> : <p className="text-sm text-muted">{empty}</p>}
    </Panel>
  )
}

function Agreement({ insights }) {
  return (
    <Panel icon={Scale} title="Agreement by topic">
      <table className="w-full text-left text-sm">
        <thead className="text-xs text-muted uppercase"><tr><th className="pb-2">Topic</th><th className="pb-2 text-right">Comments</th><th className="pb-2 text-right">For</th><th className="pb-2 text-right">Against</th><th className="pb-2 pl-4">Reading</th></tr></thead>
        <tbody>
          {insights.topics.map((t) => (
            <tr key={t.topic} className="border-t border-line"><td className="py-2 font-semibold">{t.topic}</td><td className="text-right tabular-nums">{t.comments}</td><td className="text-right tabular-nums">{t.for}</td><td className="text-right tabular-nums">{t.against}</td><td className="pl-4">{t.stance === 'unclear' ? 'Too few opinions' : humanize(t.stance)}</td></tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}

function ReviewDraft({ report, onDone }) {
  const [text, setText] = useState({ executive_summary: report.content.executive_summary ?? '', public_opinion: report.content.public_opinion ?? '' })
  const { busy, notice, run } = useAction()
  const decide = async (approved) => {
    const changed = Object.fromEntries(Object.entries(text).filter(([k, v]) => v && v !== report.content[k]))
    if (await run('review', () => manageService.reviewAiReport(report.id, { approved, ...(approved ? changed : {}) }))) onDone()
  }
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-tint-amber px-3 py-2 text-sm text-mix-text">This is a draft. Nobody outside administration can see it until you approve it.</p>
      {[['executive_summary', 'Summary'], ['public_opinion', 'What people think']].map(([key, label]) => (
        <div key={key}><label htmlFor={key} className="label">{label}</label><textarea id={key} rows={5} className="input" value={text[key]} onChange={(e) => setText((t) => ({ ...t, [key]: e.target.value }))} /></div>
      ))}
      <ReportSections content={{ ...report.content, executive_summary: null, public_opinion: null }} />
      {report.content.notice && <p className="text-xs text-muted">{report.content.notice}</p>}
      <div className="flex gap-2"><button className="btn btn-dark text-sm" disabled={busy} onClick={() => decide(true)}>Approve and publish</button><button className="btn btn-ghost text-sm" disabled={busy} onClick={() => decide(false)}>Reject</button></div>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
    </div>
  )
}

function Reports({ id }) {
  const state = useAsync(() => manageService.aiReports(id), [id])
  const { busy, notice, run } = useAction()
  const [latest] = state.data ?? []
  const generating = latest?.status === 'generating'
  const { reload } = state
  useEffect(() => {
    if (!generating) return
    const timer = setInterval(reload, 4000)
    return () => clearInterval(timer)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generating])
  const start = async () => {
    if (await run('start', () => manageService.startAiReport(id))) reload()
  }
  return (
    <Panel icon={FileText} title="AI report">
      {!generating && latest?.status !== 'awaiting_review' && <button onClick={start} disabled={busy} className="btn btn-primary mb-4 text-sm">Write a new report</button>}
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      {generating && <p className="flex items-center gap-2 text-sm"><Loader2 size={16} className="animate-spin" /> The report is being written…</p>}
      {latest?.status === 'awaiting_review' && <ReviewDraft key={latest.id} report={latest} onDone={reload} />}
      {latest?.status === 'approved' && <><div className="mb-3 flex items-center gap-2 text-sm text-muted"><ProvenanceBadge kind="human" /> Published {formatDate(latest.reviewed_at)}</div><ReportSections content={latest.content} /></>}
      {['rejected', 'failed'].includes(latest?.status) && <p className="text-sm text-muted">{latest.status === 'failed' ? 'The last report could not be written. Check that the AI service is running.' : 'The last draft was rejected.'}</p>}
    </Panel>
  )
}

export default function Insights() {
  const { id } = useParams()
  const consultation = useAsync(() => manageService.consultation(id), [id])
  const state = useAsync(() => manageService.insights(id), [id])
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHead title="Insights" sub={consultation.data?.consultation.title}>
        <button onClick={() => window.print()} className="btn btn-ghost text-sm"><Printer size={16} /> Print or save as PDF</button>
        <Link to={`/admin/consultations/${id}`} className="btn btn-ghost text-sm">Edit consultation</Link>
      </PageHead>
      <Loaded state={state} isEmpty={(d) => !d.comments} empty="There are no published and analysed comments yet.">
        {(d) => (
          <>
            <div className="card p-5"><p className="mb-3 font-semibold">{d.comments} published comments</p><SentimentBar showLegend sentiment={Object.fromEntries(Object.entries(d.sentiment).map(([k, v]) => [k, v.percent]))} /></div>
            <Agreement insights={d} />
            <div className="grid gap-6 md:grid-cols-3">
              <Items icon={AlertTriangle} title="Concerns" items={d.concerns} empty="No concerns found." />
              <Items icon={Lightbulb} title="Suggestions" items={d.suggestions} empty="No suggestions found." />
              <Items icon={HelpCircle} title="Questions" items={d.questions} empty="No questions found." />
            </div>
            {d.contradictions.length > 0 && <Panel icon={Split} title="Comments that contradict themselves"><Ids ids={d.contradictions.map((x) => x.comment_id ?? x.id ?? x)} /></Panel>}
          </>
        )}
      </Loaded>
      <Reports id={id} />
    </div>
  )
}
