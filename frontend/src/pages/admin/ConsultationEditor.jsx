import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FileText, Landmark, Loader2, Plus, Settings2, Trash2 } from 'lucide-react'
import { manageService } from '../../services'
import { useAction, useAsync } from '../../hooks'
import { humanize } from '../../lib/labels'
import { StatusBadge } from '../../components/ui/Badges'
import { Field, FormAlert } from '../../components/auth/AuthShell'
import { Panel } from '../../components/dashboard/Widgets'
import { Loaded, PageHead, useCategories } from '../../components/admin/Kit'
import { StatusActions } from './Consultations'

const QUESTION_TYPES = ['textarea', 'text', 'yes_no', 'rating', 'single_choice', 'multiple_choice']
const needsOptions = (type) => type.endsWith('_choice')
const EMPTY = {
  title: '', summary: '', description: '', objectives: '', policy_text: '', organization: '', image: '', category_id: '',
  start_date: '', end_date: '', visibility: 'public', questions: [],
}

const toForm = (c) => ({
  title: c.title, summary: c.summary ?? '', description: c.description, objectives: c.objectives ?? '', policy_text: c.policyText ?? '',
  organization: c.organization ?? '', image: c.image ?? '', category_id: c.categoryId, start_date: c.startDate ?? '', end_date: c.endDate ?? '',
  visibility: c.visibility,
  questions: c.questions.map((q) => ({ id: q.id, question_text: q.text, question_type: q.type, options: Array.isArray(q.options) ? q.options.join('\n') : '', is_required: q.required })),
})

const toRequest = (form) => ({
  ...Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : v])),
  category_id: form.category_id ? Number(form.category_id) : null,
  questions: form.questions.map((q) => ({ ...q, options: needsOptions(q.question_type) ? q.options.split('\n').map((o) => o.trim()).filter(Boolean) : null })),
})

function TextArea({ label, id, rows = 4, hint, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <textarea id={id} rows={rows} className="input" {...props} />
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  )
}

function QuestionEditor({ questions, onChange }) {
  const set = (i, patch) => onChange(questions.map((q, n) => (n === i ? { ...q, ...patch } : q)))
  return (
    <fieldset className="space-y-3">
      <legend className="label">Questions</legend>
      {questions.map((q, i) => (
        <div key={q.id ?? `new-${i}`} className="rounded-xl border border-line p-3">
          <div className="flex flex-wrap gap-2">
            <input className="input min-w-60 flex-1" aria-label={`Question ${i + 1}`} value={q.question_text} onChange={(e) => set(i, { question_text: e.target.value })} required />
            <select className="input w-auto" aria-label="Answer type" value={q.question_type} onChange={(e) => set(i, { question_type: e.target.value })}>
              {QUESTION_TYPES.map((t) => <option key={t} value={t}>{{ text: 'Short text', textarea: 'Long text', yes_no: 'Yes or no', rating: 'Rating 1 to 5' }[t] ?? humanize(t)}</option>)}
            </select>
            <button type="button" className="btn btn-ghost px-3" aria-label="Remove question" onClick={() => onChange(questions.filter((_, n) => n !== i))}><Trash2 size={16} /></button>
          </div>
          {needsOptions(q.question_type) && <textarea className="input mt-2" rows={3} required aria-label="Options, one per line" placeholder="One option per line" value={q.options} onChange={(e) => set(i, { options: e.target.value })} />}
          <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-ink" checked={q.is_required} onChange={(e) => set(i, { is_required: e.target.checked })} /> Required</label>
        </div>
      ))}
      <button type="button" className="btn btn-ghost px-3 py-1.5 text-sm" onClick={() => onChange([...questions, { question_text: '', question_type: 'textarea', options: '', is_required: false }])}><Plus size={15} /> Add question</button>
    </fieldset>
  )
}

function CategoryField({ value, onChange }) {
  const { data, reload } = useCategories()
  const [name, setName] = useState('')
  const { busy, notice, run } = useAction()
  const add = async () => {
    const created = await run('add', () => manageService.createCategory(name.trim()))
    if (created) {
      setName('')
      reload()
      onChange(created.id)
    }
  }
  return (
    <div>
      <label htmlFor="category" className="label">Category</label>
      <select id="category" className="input" required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose…</option>
        {data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <details className="mt-1.5 text-xs"><summary className="cursor-pointer text-muted">Add a category</summary>
        <div className="mt-2 flex gap-2"><input className="input py-1.5" aria-label="New category" value={name} onChange={(e) => setName(e.target.value)} /><button type="button" className="btn btn-ghost px-3 py-1 text-xs" disabled={busy || !name.trim()} onClick={add}>Add</button></div>
        <FormAlert type={notice.type}>{notice.text}</FormAlert>
      </details>
    </div>
  )
}

function DetailsForm({ id, initial }) {
  const [form, setForm] = useState(initial)
  const { busy, notice, run } = useAction()
  const navigate = useNavigate()
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const submit = async (e) => {
    e.preventDefault()
    const saved = await run('save', () => manageService.saveConsultation(id, toRequest(form)))
    if (saved && !id) navigate(`/admin/consultations/${saved.id}`, { replace: true })
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="title" label="Title" required minLength={5} value={form.title} onChange={set('title')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <CategoryField value={form.category_id} onChange={(category_id) => setForm((f) => ({ ...f, category_id }))} />
        <Field id="organization" label="Organisation" value={form.organization} onChange={set('organization')} />
        <Field id="start" label="Opens on" type="date" value={form.start_date} onChange={set('start_date')} />
        <Field id="end" label="Last day" type="date" value={form.end_date} onChange={set('end_date')} hint="Closes by itself after this day." />
        <div>
          <label htmlFor="visibility" className="label">Who can see it</label>
          <select id="visibility" className="input" value={form.visibility} onChange={set('visibility')}>
            <option value="public">Everyone</option><option value="registered">Signed-in users</option><option value="private">Administrators only</option>
          </select>
        </div>
        <Field id="image" label="Picture (optional)" value={form.image} onChange={set('image')} hint="An https:// address. Without one, the category's picture is used." />
      </div>
      <TextArea id="summary" label="Short summary" rows={2} maxLength={1000} value={form.summary} onChange={set('summary')} />
      <TextArea id="description" label="Description" rows={6} required minLength={20} value={form.description} onChange={set('description')} />
      <TextArea id="objectives" label="Objectives" rows={2} value={form.objectives} onChange={set('objectives')} />
      <TextArea id="policy" label="Policy text" rows={6} value={form.policy_text} onChange={set('policy_text')} hint="The AI uses this for plain-language summaries and drafted replies." />
      <QuestionEditor questions={form.questions} onChange={(questions) => setForm((f) => ({ ...f, questions }))} />
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <button className="btn btn-primary" disabled={busy}>{busy && <Loader2 size={16} className="animate-spin" />} {id ? 'Save changes' : 'Save draft'}</button>
    </form>
  )
}

function DocumentsForm({ id, documents, onChange }) {
  const { busy, notice, run } = useAction()
  const upload = async (e) => {
    const input = e.target
    if (input.files[0] && (await run('upload', () => manageService.uploadDocument(id, input.files[0])))) onChange()
    input.value = ''
  }
  const remove = async (doc) => {
    if (await run(doc.id, () => manageService.removeDocument(doc.id))) onChange()
  }
  return (
    <div className="space-y-3">
      <ul className="space-y-2 text-sm">
        {documents.map((d) => <li key={d.id} className="flex items-center justify-between rounded-lg bg-cream px-3 py-2">{d.name}<button onClick={() => remove(d)} disabled={busy} aria-label={`Remove ${d.name}`}><Trash2 size={15} /></button></li>)}
      </ul>
      <input type="file" aria-label="Upload a document" onChange={upload} disabled={busy} accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg" className="text-sm" />
      <p className="text-xs text-muted">PDF, Word, Excel, CSV, text or picture, up to 10 MB.</p>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
    </div>
  )
}

const NEW_CHANGE = { issue: '', decision: 'accepted', before: '', after: '', reason: '' }

function OutcomeForm({ id, outcome }) {
  const [summary, setSummary] = useState(outcome?.summary ?? '')
  const [changes, setChanges] = useState(outcome?.changes ?? [])
  const { busy, notice, run } = useAction()
  const set = (i, key) => (e) => setChanges((l) => l.map((c, n) => (n === i ? { ...c, [key]: e.target.value } : c)))
  const submit = (e) => {
    e.preventDefault()
    run('save', () => manageService.saveOutcome(id, { summary, changes }))
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <TextArea id="outcome-summary" label="What was decided" required minLength={10} value={summary} onChange={(e) => setSummary(e.target.value)} />
      {changes.map((c, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-line p-3">
          <div className="flex gap-2">
            <input className="input flex-1" required aria-label="Issue people raised" placeholder="Issue people raised" value={c.issue} onChange={set(i, 'issue')} />
            <select className="input w-auto" aria-label="Decision" value={c.decision} onChange={set(i, 'decision')}><option value="accepted">Accepted</option><option value="partly">Partly accepted</option><option value="rejected">Not accepted</option></select>
            <button type="button" className="btn btn-ghost px-3" aria-label="Remove" onClick={() => setChanges((l) => l.filter((_, n) => n !== i))}><Trash2 size={16} /></button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <textarea className="input" rows={2} aria-label="Policy before" placeholder="Policy before" value={c.before ?? ''} onChange={set(i, 'before')} />
            <textarea className="input" rows={2} aria-label="Policy after" placeholder="Policy after" value={c.after ?? ''} onChange={set(i, 'after')} />
          </div>
          <textarea className="input" rows={2} required aria-label="Reason" placeholder="Why" value={c.reason} onChange={set(i, 'reason')} />
        </div>
      ))}
      <button type="button" className="btn btn-ghost px-3 py-1.5 text-sm" onClick={() => setChanges((l) => [...l, NEW_CHANGE])}><Plus size={15} /> Add a decision</button>
      <FormAlert type={notice.type}>{notice.text}</FormAlert>
      <button className="btn btn-dark" disabled={busy}>Save outcome</button>
    </form>
  )
}

function Editor({ id, data, reload }) {
  const navigate = useNavigate()
  const { consultation: c, next, outcome } = data
  const { busy, notice, run } = useAction()
  const canDelete = ['draft', 'review'].includes(c.status)
  const [sure, setSure] = useState(false)
  const remove = async () => {
    if (await run('delete', () => manageService.deleteConsultation(id))) navigate('/admin/consultations', { replace: true })
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
      <div className="space-y-6">
        <Panel icon={FileText} title="Details"><DetailsForm id={id} initial={toForm(c)} /></Panel>
        {['closed', 'analysis'].includes(c.status) && <Panel icon={Landmark} title="Outcome"><OutcomeForm id={id} outcome={outcome} /></Panel>}
      </div>
      <aside className="space-y-6">
        <Panel icon={Settings2} title="Status">
          <div className="space-y-3">
            <StatusBadge status={c.status} />
            <StatusActions id={id} next={next} onMoved={reload} />
            <Link to={`/consultations/${id}`} className="block text-sm text-blue hover:underline">View as a reader</Link>
            <Link to={`/admin/consultations/${id}/insights`} className="block text-sm text-blue hover:underline">AI insights and reports</Link>
            {canDelete && (sure ? <button className="btn border-rose bg-white px-3 py-1 text-xs text-rose" disabled={busy} onClick={remove}>Really delete</button> : <button className="text-sm text-neg hover:underline" onClick={() => setSure(true)}>Delete</button>)}
            <FormAlert type={notice.type}>{notice.text}</FormAlert>
          </div>
        </Panel>
        <Panel icon={FileText} title="Documents"><DocumentsForm id={id} documents={c.documents} onChange={reload} /></Panel>
      </aside>
    </div>
  )
}

export default function ConsultationEditor() {
  const { id } = useParams()
  const state = useAsync(() => (id ? manageService.consultation(id) : Promise.resolve({})), [id])
  return (
    <div className="mx-auto max-w-6xl">
      <PageHead title={id ? 'Edit consultation' : 'New consultation'} />
      {id ? <Loaded state={state}>{(d) => <Editor key={id} id={id} data={d} reload={state.reload} />}</Loaded> : <Panel icon={FileText} title="Details"><DetailsForm initial={EMPTY} /></Panel>}
    </div>
  )
}
