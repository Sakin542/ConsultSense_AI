import { AnimatePresence, motion } from 'framer-motion'
import { EyeOff, Radio } from 'lucide-react'
import { timeAgo } from '../../lib/labels'
import { SentimentBadge } from '../ui/Badges'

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

export function LiveFeedPanel({ items, className = '' }) {
  return (
    <div className={`card overflow-hidden ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-cream px-4 py-3">
        <p className="flex items-center gap-2 font-display font-bold">
          <Radio size={17} /> Latest published comments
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
                <span className="ml-auto shrink-0 text-muted tabular-nums">{timeAgo(c.createdAt)}</span>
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
