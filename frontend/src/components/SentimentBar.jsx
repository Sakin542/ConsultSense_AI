import { motion } from 'framer-motion'

export const SENTIMENT_COLORS = {
  // Validated for colour-blind separation; always shown with labels/legends.
  positive: '#138a72',
  neutral: '#9aa0ac',
  negative: '#e0412f',
  mixed: '#c98a12',
}

const ORDER = ['positive', 'neutral', 'mixed', 'negative']

/** Stacked 100% bar with 2px gaps between segments. */
export default function SentimentBar({ sentiment, showLegend = false, height = 'h-3' }) {
  const total = ORDER.reduce((s, k) => s + (sentiment[k] || 0), 0)
  if (!total) return <div className={`${height} rounded-full border border-dashed border-line`} title="No feedback yet" />
  return (
    <div>
      <div className={`flex ${height} gap-[2px] overflow-hidden rounded-full`}>
        {ORDER.map((k, i) =>
          sentiment[k] ? (
            <motion.div
              key={k}
              title={`${k}: ${sentiment[k]}%`}
              style={{ background: SENTIMENT_COLORS[k] }}
              initial={{ width: 0 }}
              whileInView={{ width: `${(sentiment[k] / total) * 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: i * 0.08 }}
            />
          ) : null,
        )}
      </div>
      {showLegend && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {ORDER.map((k) => (
            <span key={k} className="flex items-center gap-1.5 capitalize">
              <span className="size-2.5 rounded-full" style={{ background: SENTIMENT_COLORS[k] }} />
              {k} <b className="text-ink tabular-nums">{sentiment[k]}%</b>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
