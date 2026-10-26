import { AnimatePresence, motion } from 'framer-motion'
import { Radio, Users, MessageSquare, Activity, Flame, EyeOff } from 'lucide-react'
import { SentimentBadge } from '../ui/Badges'
import { SENTIMENT_COLORS } from '../SentimentBar'
import { useNow } from '../../hooks/useLiveFeed'

const SENTIMENT_ORDER = ['positive', 'neutral', 'mixed', 'negative']

function LiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-tint-red px-2.5 py-0.5 text-xs font-bold tracking-wider text-neg uppercase">
      <span className="relative flex size-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-neg opacity-75" />
        <span className="relative size-2 rounded-full bg-neg" />
      </span>
      Live
    </span>
  )
}

/** Number that rolls upward each time it changes. */
function Ticker({ value, className = '' }) {
  return (
    <span className={`relative inline-flex overflow-hidden tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {value.toLocaleString()}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

const ago = (now, at) => {
  const s = Math.max(0, Math.round((now - at) / 1000))
  if (s < 5) return 'just now'
  if (s < 60) return `${s}s ago`
  return `${Math.floor(s / 60)}m ago`
}

export function LiveFeedPanel({ items, className = '' }) {
  const now = useNow()
  return (
    <div className={`card overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-cream px-4 py-3">
        <p className="flex items-center gap-2 font-display font-bold">
          <Radio size={17} /> Incoming comments
        </p>
        <LiveBadge />
      </div>
      <ul className="relative h-[372px] space-y-2.5 overflow-hidden p-3">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((c) => (
            <motion.li
              key={c.id}
              layout
              initial={{ opacity: 0, y: -24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.2 } }}
              transition={{ duration: 0.45 }}
              className="relative isolate overflow-hidden rounded-xl border border-line bg-white p-3"
            >
              {/* new-arrival flash; a fading overlay works in both themes */}
              <motion.span
                className="pointer-events-none absolute inset-0 -z-10 bg-peach"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 1.6 }}
              />
              <div className="flex items-center gap-2 text-xs">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-peach text-[11px] font-bold">
                  {c.anonymous ? <EyeOff size={11} /> : c.author[0]}
                </span>
                <span className="truncate font-semibold">{c.author}</span>
                <span className="ml-auto shrink-0 text-muted tabular-nums">{ago(now, c.at)}</span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-sm leading-snug">{c.text}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                <SentimentBadge value={c.sentiment} confidence={c.confidence} />
                <span className="rounded-full bg-tint-gray px-2 py-0.5 font-semibold">{c.language}</span>
                <span className="truncate text-muted">{c.consultation}</span>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-white" />
      </ul>
    </div>
  )
}

function Sparkline({ data }) {
  const w = 240
  const h = 56
  const max = Math.max(...data, 1)
  const min = Math.min(...data)
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 4 - ((v - min) / (max - min || 1)) * (h - 10)])
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const [lx, ly] = pts[pts.length - 1]
  // CSS transitions on d/cx/cy morph the line smoothly between updates.
  const ease = { transition: 'd 0.6s ease, cx 0.6s ease, cy 0.6s ease' }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-14 w-full overflow-visible" preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill="#138a72" fillOpacity="0.1" style={ease} />
      <path d={line} fill="none" stroke="#138a72" strokeWidth="2" strokeLinejoin="round" style={ease} />
      <circle cx={lx} cy={ly} r="4" fill="#138a72" strokeWidth="2" style={{ ...ease, stroke: 'var(--color-white)' }} />
    </svg>
  )
}

export function LivePulsePanel({ today, online, rate, mix, trending, className = '' }) {
  const now = useNow()
  const clock = new Date(now).toLocaleTimeString('en-GB')
  return (
    <div className={`card overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-cream px-4 py-3">
        <p className="flex items-center gap-2 font-display font-bold">
          <Activity size={17} /> Platform pulse
        </p>
        <span className="font-mono text-xs font-semibold tabular-nums">{clock}</span>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-line p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
              <MessageSquare size={12} /> Today
            </p>
            <Ticker value={today} className="mt-1 font-display text-2xl font-bold" />
          </div>
          <div className="rounded-xl border border-line p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted uppercase">
              <Users size={12} /> Online
            </p>
            <p className="mt-1 flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-pos" />
              <Ticker value={online} className="font-display text-2xl font-bold" />
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Comments / min</p>
            <Ticker value={rate[rate.length - 1]} className="font-display text-lg font-bold" />
          </div>
          <Sparkline data={rate} />
        </div>

        <div>
          <p className="mb-2 text-[11px] font-semibold tracking-wide text-muted uppercase">Sentiment · last 60 comments</p>
          <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
            {SENTIMENT_ORDER.map((k) => (
              <motion.div
                key={k}
                className="h-full"
                style={{ background: SENTIMENT_COLORS[k] }}
                animate={{ width: `${mix[k]}%` }}
                transition={{ duration: 0.6 }}
              />
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            {SENTIMENT_ORDER.map((k) => (
              <span key={k} className="flex items-center gap-1.5 capitalize">
                <span className="size-2.5 rounded-full" style={{ background: SENTIMENT_COLORS[k] }} />
                {k}
                <b className="ml-auto tabular-nums">{mix[k]}%</b>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-line bg-peach-soft p-3">
          <Flame size={18} className="shrink-0 text-neg" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wide text-muted uppercase">Trending now</p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={trending?.topic ?? 'none'}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="truncate font-display font-bold"
              >
                {trending ? trending.topic : 'Listening…'}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  )
}
