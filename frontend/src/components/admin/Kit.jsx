// Small pieces shared by the administration pages.
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { errorMessage } from '../../api/client'
import { consultationService, manageService } from '../../services'
import { useAsync } from '../../hooks'
import { FormAlert } from '../auth/AuthShell'

export function PageHead({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="eyebrow">Administration</p>
        <h1 className="mt-2 text-3xl font-extrabold">{title}</h1>
        {sub && <p className="mt-1 max-w-2xl text-muted">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  )
}

export function Pager({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      <span className="text-muted">Page {meta.current_page} of {meta.last_page} · {meta.total} in total</span>
      <div className="flex gap-2">
        <button className="btn btn-ghost px-3 py-1.5" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
        <button className="btn btn-ghost px-3 py-1.5" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </div>
  )
}

/** Loading, error and empty states around a loaded list. */
export function Loaded({ state, empty, isEmpty, children }) {
  if (state.error) return <FormAlert>{errorMessage(state.error)}</FormAlert>
  if (!state.data) return <div className="grid place-items-center py-16"><Loader2 className="animate-spin" size={28} /></div>
  if (isEmpty?.(state.data)) return <p className="card py-12 text-center text-muted">{empty}</p>
  return children(state.data)
}

/** A filtered, paged list. Changing a filter goes back to page 1. */
export function useList(loader, filters) {
  const key = JSON.stringify(filters)
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [key])
  return { ...useAsync(() => loader({ ...filters, page }), [key, page]), setPage }
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-5 flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 sm:inline-flex" role="tablist">
      {tabs.map(([key, label, count]) => (
        <button key={key} role="tab" aria-selected={value === key} onClick={() => onChange(key)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${value === key ? 'bg-ink text-white' : 'hover:bg-cream'}`}>
          {label}{count > 0 && <span className="ml-1.5 rounded-full bg-rose px-1.5 text-xs text-white">{count}</span>}
        </button>
      ))}
    </div>
  )
}

export function Select({ label, value, onChange, options, all }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="input w-auto max-w-60 py-2 text-sm">
      {all && <option value="">{all}</option>}
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  )
}

export function ConsultationSelect({ value, onChange }) {
  const { data } = useAsync(() => manageService.consultations({ per_page: 100 }), [])
  return <Select label="Consultation" all="All consultations" value={value} onChange={onChange} options={(data?.consultations ?? []).map((c) => [c.id, c.title])} />
}

export const useCategories = () => useAsync(() => consultationService.categories(), [])
