// Small animated "product in action" cards used as page illustrations.
import { motion } from 'framer-motion'
import { Bot, UserCheck, TrendingUp, AlertTriangle, Languages, Tag, Sparkles, ArrowRight } from 'lucide-react'
import { SentimentBadge } from '../ui/Badges'
import { SENTIMENT_COLORS } from '../SentimentBar'
import { useCountUp } from '../../hooks'

const ease = [0.22, 1, 0.36, 1]

function Shell({ children, className = '' }) {
  return <div className={`rounded-2xl border border-line bg-white p-4 text-ink ${className}`}>{children}</div>
}

function Title({ icon: Icon, children }) {
  return (
    <p className="mb-3 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">
      <Icon size={13} strokeWidth={2.5} /> {children}
    </p>
  )
}

export function CommentCard({
  name = 'Nusrat J.',
  text = 'Student concessions are a great idea — but buses must run on time.',
  sentiment = 'mixed',
  confidence = 0.86,
  className = '',
}) {
  return (
    <Shell className={className}>
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-full border border-line bg-peach font-display text-sm font-bold">
          {name[0]}
        </span>
        <div className="leading-tight">
          <p className="text-sm font-semibold">{name}</p>
          <p className="text-[11px] text-muted">Public comment · just now</p>
        </div>
      </div>
      <p className="mt-3 text-sm leading-snug">{text}</p>
      <motion.div
        className="mt-3"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.1, duration: 0.4 }}
      >
        <SentimentBadge value={sentiment} confidence={confidence} />
      </motion.div>
    </Shell>
  )
}

export function DonutCard({ value = 72, label = 'Support', sub = 'Fare Revision 2026', color = SENTIMENT_COLORS.positive, className = '' }) {
  const [ref, v] = useCountUp(value, 1600)
  const r = 34
  const c = 2 * Math.PI * r
  return (
    <Shell className={className}>
      <div ref={ref} className="flex items-center gap-3">
        <svg viewBox="0 0 84 84" className="size-20 shrink-0 -rotate-90">
          <circle cx="42" cy="42" r={r} fill="none" strokeWidth="10" style={{ stroke: 'var(--color-tint-gray)' }} />
          <circle
            cx="42" cy="42" r={r} fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)}
          />
        </svg>
        <div>
          <p className="font-display text-3xl leading-none font-bold tabular-nums">{Math.round(v)}%</p>
          <p className="mt-1 text-sm font-semibold">{label}</p>
          <p className="text-[11px] text-muted">{sub}</p>
        </div>
      </div>
    </Shell>
  )
}

export function TrendCard({ topic = 'Women’s Safety', change = '+38%', className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={TrendingUp}>Trending topic</Title>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="font-display text-lg leading-tight font-bold">{topic}</p>
          <span className="mt-1 inline-block rounded-full bg-tint-red px-2 text-xs font-bold whitespace-nowrap text-neg">{change} this week</span>
        </div>
        <svg viewBox="0 0 90 40" className="h-10 w-24 shrink-0 overflow-visible">
          <motion.path
            d="M2 34 L16 30 L28 32 L42 22 L54 25 L68 12 L88 4"
            fill="none" stroke={SENTIMENT_COLORS.negative} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.4, ease }}
          />
          <motion.circle cx="88" cy="4" r="4" fill={SENTIMENT_COLORS.negative} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.9 }} />
        </svg>
      </div>
    </Shell>
  )
}

export function ReviewCard({ from = 'Positive', to = 'Mixed', reviewer = 'Reviewer · Farhana K.', className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={UserCheck}>Human review</Title>
      <div className="flex items-center gap-2 text-sm">
        <span className="rounded-full border border-line px-2 text-muted line-through">{from}</span>
        <ArrowRight size={14} />
        <motion.span
          className="rounded-full border border-line bg-tint-amber px-2 font-semibold"
          initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.9, type: 'spring', stiffness: 260 }}
        >
          {to}
        </motion.span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="size-6 rounded-full bg-pos p-1">
          <motion.path
            d="M5 12.5 L10 17 L19 7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.3, duration: 0.5 }}
          />
        </svg>
        <p className="text-xs text-muted">{reviewer}</p>
      </div>
    </Shell>
  )
}

export function LanguageCard({ className = '' }) {
  const rows = [
    ['English', 54, SENTIMENT_COLORS.positive],
    ['বাংলা', 31, '#4c6ed1'],
    ['Mixed', 15, SENTIMENT_COLORS.mixed],
  ]
  return (
    <Shell className={className}>
      <Title icon={Languages}>Languages detected</Title>
      <div className="space-y-2">
        {rows.map(([l, v, c], i) => (
          <div key={l} className="flex items-center gap-2 text-xs">
            <span className="w-12 font-semibold">{l}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-tint-gray">
              <motion.div className="h-full rounded-full" style={{ background: c }} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ delay: 0.5 + i * 0.15, duration: 0.9, ease }} />
            </div>
            <span className="w-8 text-right tabular-nums">{v}%</span>
          </div>
        ))}
      </div>
    </Shell>
  )
}

export function KeywordsCard({ words = ['fare', 'monthly pass', 'safety', 'students', 'delay', 'metro'], className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={Tag}>Top keywords</Title>
      <div className="flex flex-wrap gap-1.5">
        {words.map((w, i) => (
          <motion.span
            key={w}
            className={`rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold ${i < 2 ? 'bg-gold' : 'bg-cream'}`}
            initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4 + i * 0.1, type: 'spring', stiffness: 300 }}
          >
            {w}
          </motion.span>
        ))}
      </div>
    </Shell>
  )
}

export function EmotionBarsCard({ className = '' }) {
  const rows = [['Frustration', 82], ['Satisfaction', 74], ['Concern', 61], ['Joy', 48]]
  return (
    <Shell className={className}>
      <Title icon={Sparkles}>Emotion signals</Title>
      <div className="flex h-24 items-end gap-3">
        {rows.map(([l, v], i) => (
          <div key={l} className="flex flex-1 flex-col items-center gap-1">
            <motion.div
              className="w-full rounded-t-md bg-pos"
              initial={{ height: 0 }} animate={{ height: `${v}%` }} transition={{ delay: 0.3 + i * 0.12, duration: 0.8, ease }}
            />
            <span className="text-[10px] text-muted">{l.slice(0, 5)}</span>
          </div>
        ))}
      </div>
    </Shell>
  )
}

export function SummaryCard({ className = '' }) {
  const lines = [
    'Most participants support concession fares for students and seniors.',
    'Main concern: affordability for low-income daily commuters.',
    'Top suggestion: a capped monthly travel pass.',
  ]
  return (
    <Shell className={className}>
      <Title icon={Bot}>AI summary · draft</Title>
      <ul className="space-y-2 text-sm leading-snug">
        {lines.map((l, i) => (
          <motion.li
            key={l} className="flex gap-2"
            initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.35 }}
          >
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-ink" /> {l}
          </motion.li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-muted">Awaiting human validation</p>
    </Shell>
  )
}

export function AlertCard({ className = '' }) {
  return (
    <Shell className={`bg-tint-red ${className}`}>
      <div className="flex items-start gap-2.5">
        <span className="relative mt-0.5 flex size-3 shrink-0">
          <span className="absolute inset-0 animate-ping rounded-full bg-neg opacity-70" />
          <span className="relative size-3 rounded-full bg-neg" />
        </span>
        <div>
          <p className="flex items-center gap-1.5 text-sm font-bold"><AlertTriangle size={14} /> Comment spike</p>
          <p className="text-xs">+142% negative vs 7-day average</p>
        </div>
      </div>
    </Shell>
  )
}

export function StatCard({ value, label, icon: Icon, className = '' }) {
  const [ref, v] = useCountUp(value)
  return (
    <Shell className={className}>
      <div ref={ref} className="flex items-center gap-3">
        {Icon && (
          <span className="grid size-10 place-items-center rounded-xl border border-line bg-peach">
            <Icon size={18} />
          </span>
        )}
        <div>
          <p className="font-display text-2xl leading-none font-bold tabular-nums">{Math.round(v).toLocaleString()}</p>
          <p className="mt-1 text-xs text-muted">{label}</p>
        </div>
      </div>
    </Shell>
  )
}
