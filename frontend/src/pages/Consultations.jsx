import { forwardRef, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Search, CalendarDays, MessageSquare, ArrowUpRight, SearchX } from 'lucide-react'
import { consultationService } from '../services'
import { errorMessage } from '../api/client'
import { useAsync } from '../hooks'
import { daysLeft, formatDate } from '../lib/labels'
import { StatusBadge, STATUS_LABEL } from '../components/ui/Badges'
import SentimentBar from '../components/SentimentBar'
import SectionHeading from '../components/ui/SectionHeading'
import { Floating } from '../components/ui/Motion'
import { CommentTipsCard } from '../components/visuals/InfoCards'

// forwardRef lets AnimatePresence's popLayout mode measure exiting cards.
export const ConsultationCard = forwardRef(function ConsultationCard({ c }, ref) {
  const left = daysLeft(c.endDate)
  const open = ['published', 'closing'].includes(c.status)
  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      className="card card-hover group relative flex flex-col overflow-hidden"
    >
      <div className="relative h-44 overflow-hidden">
        {c.image ? (
          <img
            src={c.image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-tint-blue" />
        )}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="chip border-white/70 bg-white/95 font-medium shadow-soft">{c.category}</span>
          <StatusBadge status={c.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg leading-snug font-bold">{c.title}</h3>
        <p className="mt-0.5 text-xs text-muted">{c.organization}</p>
        <p className="mt-2 line-clamp-2 text-sm text-ink/80">{c.summary}</p>

        <div className="mt-auto pt-4">
          <SentimentBar sentiment={c.sentiment} height="h-2" />
        </div>

        <div className="flex items-center gap-x-4 gap-y-2 pt-4 text-xs whitespace-nowrap text-muted">
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} />
            {open && left > 0 ? <b className="font-semibold text-ink">{left} days left</b> : formatDate(c.endDate)}
          </span>
          <span className="flex items-center gap-1.5"><MessageSquare size={14} /> {c.commentsCount.toLocaleString()}</span>
          <Link
            to={`/consultations/${c.id}`}
            aria-label={`${open ? 'Read and comment on' : 'View'} ${c.title}`}
            className="ml-auto grid size-9 shrink-0 place-items-center rounded-full bg-tint-blue text-blue transition-colors after:absolute after:inset-0 group-hover:bg-blue group-hover:text-white"
          >
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </motion.article>
  )
})

export function CardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="h-44 bg-tint-gray" />
      <div className="p-5">
        <div className="h-5 w-4/5 rounded bg-sand" />
        <div className="mt-3 h-4 w-full rounded bg-cream" />
        <div className="mt-2 h-4 w-2/3 rounded bg-cream" />
        <div className="mt-5 h-2 w-full rounded-full bg-sand" />
      </div>
    </div>
  )
}

export default function Consultations() {
  const { data, loading, error } = useAsync(() => consultationService.list(), [])
  const { data: categories } = useAsync(() => consultationService.categories(), [])
  const [params] = useSearchParams()
  const [q, setQ] = useState(() => params.get('q') ?? '')
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('all')

  const filtered = useMemo(() => {
    if (!data) return []
    const term = q.trim().toLowerCase()
    return data.filter(
      (c) =>
        (category === 'All' || c.category === category) &&
        (status === 'all' || c.status === status) &&
        (!term || `${c.title} ${c.summary} ${c.organization ?? ''} ${c.topics.join(' ')}`.toLowerCase().includes(term)),
    )
  }, [data, q, category, status])

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="relative flex items-end justify-between gap-6">
        <SectionHeading
          eyebrow="Consultation explorer"
          title={<>Open Consultations</>}
          subtitle="Read proposals, share your view, and see how the public is responding — in real time."
        />
        <Floating className="hidden w-80 shrink-0 md:block" delay={0.2}>
          <CommentTipsCard />
        </Floating>
      </div>

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search consultations</span>
          <Search className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" size={18} />
          <input
            className="input pl-11"
            placeholder="Search by title, topic or organization…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <select className="input lg:w-56" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="all">All statuses</option>
          {Object.entries(STATUS_LABEL).filter(([k]) => !['draft', 'review'].includes(k)).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {['All', ...(categories ?? []).map((c) => c.name)].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`relative shrink-0 rounded-full border border-line px-4 py-1.5 font-display text-sm font-semibold transition-colors ${
              category === cat ? '' : 'bg-white hover:bg-cream'
            }`}
          >
            {category === cat && (
              <motion.span layoutId="cat-pill" className="absolute inset-0 -z-10 rounded-full bg-peach" />
            )}
            {cat}
          </button>
        ))}
      </div>

      {error && <p className="mt-10 text-rose">{errorMessage(error)}</p>}

      <motion.div layout className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)
          : (
            <AnimatePresence mode="popLayout">
              {filtered.map((c) => <ConsultationCard key={c.id} c={c} />)}
            </AnimatePresence>
          )}
      </motion.div>

      {!loading && data && filtered.length === 0 && (
        <div className="mt-6 grid place-items-center rounded-2xl border border-dashed border-line py-16 text-center">
          <SearchX size={36} className="text-muted" />
          <p className="mt-3 font-display text-lg font-semibold">No consultations match</p>
          <button className="mt-3 text-sm underline" onClick={() => { setQ(''); setCategory('All'); setStatus('all') }}>
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
