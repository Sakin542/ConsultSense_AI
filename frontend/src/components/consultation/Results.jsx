// What came out of a consultation: the official outcome, the approved AI report and answered questions.
import { ProvenanceBadge } from '../ui/Badges'
import { formatDate } from '../../lib/labels'

const DECISION = { accepted: ['Accepted', 'bg-tint-green text-pos'], partly: ['Partly accepted', 'bg-tint-amber text-mix-text'], rejected: ['Not accepted', 'bg-tint-red text-neg'] }

export function ReportSections({ content }) {
  return (
    <div className="space-y-4">
      {[['Summary', content.executive_summary], ['What people think', content.public_opinion]].map(([label, text]) => text && (
        <div key={label}><p className="font-semibold">{label}</p><p className="mt-1 leading-relaxed whitespace-pre-line">{text}</p></div>
      ))}
      {[['Main concerns', content.concerns], ['Suggestions', content.suggestions], ['Important issues', content.important_issues]].map(([label, items]) => items?.length > 0 && (
        <div key={label}>
          <p className="font-semibold">{label}</p>
          <ul className="mt-1 list-inside list-disc space-y-1">
            {items.map((i) => <li key={i.statement}>{i.statement} <span className="text-xs text-muted">({i.comment_ids.map((id) => `#${id}`).join(', ')})</span></li>)}
          </ul>
        </div>
      ))}
    </div>
  )
}

export function Outcome({ outcome }) {
  return (
    <section className="card border-2 border-ink p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-bold">Official outcome</h2><ProvenanceBadge kind="official" /></div>
      <p className="mt-1 text-sm text-muted">Published {formatDate(outcome.publishedAt)}</p>
      <p className="mt-3 leading-relaxed whitespace-pre-line">{outcome.summary}</p>
      <ul className="mt-5 space-y-4">
        {outcome.changes.map((c) => {
          const [label, cls] = DECISION[c.decision]
          return (
            <li key={c.issue} className="rounded-xl border border-line p-4">
              <p className="flex flex-wrap items-center gap-2 font-semibold">{c.issue} <span className={`chip border-transparent ${cls}`}>{label}</span></p>
              {(c.before || c.after) && (
                <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-lg bg-cream p-3"><dt className="text-xs font-semibold text-muted">Before</dt><dd>{c.before || 'Not in the proposal'}</dd></div>
                  <div className="rounded-lg bg-tint-green p-3"><dt className="text-xs font-semibold text-muted">After</dt><dd>{c.after || 'No change'}</dd></div>
                </dl>
              )}
              <p className="mt-2 text-sm"><b>Why:</b> {c.reason}</p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function ApprovedReport({ report }) {
  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-2xl font-bold">Feedback report</h2><ProvenanceBadge kind="human" /></div>
      <p className="mt-1 mb-4 text-sm text-muted">Written by AI from {report.commentCount} comments, checked and approved by a person on {formatDate(report.reviewedAt)}.</p>
      <ReportSections content={report.content} />
    </section>
  )
}

export function AnsweredQuestions({ items }) {
  if (!items.length) return null
  return (
    <section>
      <h2 className="text-2xl font-bold">Questions people asked</h2>
      <dl className="mt-4 space-y-3">
        {items.map((q) => <div key={q.id} className="card p-4"><dt className="font-semibold">{q.question}</dt><dd className="mt-1 whitespace-pre-line">{q.answer}</dd></div>)}
      </dl>
    </section>
  )
}
