import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BrainCircuit, Pencil, Plus } from 'lucide-react'
import { manageService } from '../../services'
import { useAction } from '../../hooks'
import { formatDate } from '../../lib/labels'
import { STATUS_LABEL, StatusBadge } from '../../components/ui/Badges'
import { FormAlert } from '../../components/auth/AuthShell'
import { Loaded, PageHead, Pager, Select, useList } from '../../components/admin/Kit'

const MOVE_LABEL = {
  draft: 'Back to draft', review: 'Send to review', published: 'Publish', closed: 'Close', analysis: 'Start analysis',
  outcome_published: 'Publish outcome', archived: 'Archive',
}
// These are announced to people or end participation, so they ask first.
const CONFIRM = {
  published: 'Publish now? Every verified user is notified.',
  closed: 'Close now? People can no longer comment.',
  outcome_published: 'Publish the outcome? Participants are notified.',
}

export function StatusActions({ id, next, onMoved }) {
  const [asking, setAsking] = useState(null)
  const { busy, notice, run } = useAction()
  const move = async (to) => {
    setAsking(null)
    const result = await run(to, () => manageService.moveConsultation(id, to))
    if (result) onMoved(result)
  }
  return (
    <div>
      {asking ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {CONFIRM[asking]}
          <button className="btn btn-dark px-3 py-1 text-xs" onClick={() => move(asking)}>Yes</button>
          <button className="btn btn-ghost px-3 py-1 text-xs" onClick={() => setAsking(null)}>Cancel</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {next.map((to) => <button key={to} disabled={busy} onClick={() => (CONFIRM[to] ? setAsking(to) : move(to))} className="btn btn-ghost px-3 py-1 text-xs">{MOVE_LABEL[to]}</button>)}
        </div>
      )}
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
    </div>
  )
}

export default function AdminConsultations() {
  const [status, setStatus] = useState('')
  const list = useList(manageService.consultations, { status })
  const statuses = Object.entries(STATUS_LABEL).filter(([k]) => k !== 'closing')

  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title="Consultations" sub="Draft, review, publish, close, analyse, then publish the outcome.">
        <Select label="Status" all="All statuses" value={status} onChange={setStatus} options={statuses} />
        <Link to="/admin/consultations/new" className="btn btn-primary text-sm"><Plus size={16} /> New consultation</Link>
      </PageHead>
      <Loaded state={list} isEmpty={(d) => !d.consultations.length} empty="No consultations here yet.">
        {(d) => (
          <>
            <ul className="space-y-3">
              {d.consultations.map((c) => (
                <li key={c.id} className="card flex flex-wrap items-center gap-4 p-4">
                  <div className="min-w-60 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{c.title} <StatusBadge status={c.status} /></p>
                    <p className="text-sm text-muted">{c.category} · {formatDate(c.startDate)} to {formatDate(c.endDate)} · {c.commentsCount} published comments</p>
                  </div>
                  <StatusActions id={c.id} next={c.next} onMoved={list.reload} />
                  <div className="flex gap-2">
                    <Link to={`/admin/consultations/${c.id}/insights`} className="btn btn-ghost px-3 py-1.5 text-xs"><BrainCircuit size={14} /> Insights</Link>
                    <Link to={`/admin/consultations/${c.id}`} className="btn btn-ghost px-3 py-1.5 text-xs"><Pencil size={14} /> Edit</Link>
                  </div>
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
