import { motion } from 'framer-motion'
import { MessageSquareText, Sparkles, ArrowDown, Languages, Tag, Gavel, HeartPulse } from 'lucide-react'
import { SentimentBadge } from '../ui/Badges'

const SAMPLE =
  'The new fare plan is affordable for students, but buses are still delayed and crowded. You should add more routes.'

// Recorded output of the AI service for this sentence.
const RESULT = {
  sentiment: 'mixed', confidence: 0.93, opinion: 'Suggestion', emotion: 'Frustration', language: { label: 'English' },
  keywords: ['fare plan', 'affordable', 'crowded', 'student', 'delay'],
}

const pop = (i) => ({
  initial: { opacity: 0, scale: 0.6, y: 6 },
  whileInView: { opacity: 1, scale: 1, y: 0 },
  viewport: { once: true },
  transition: { delay: 0.5 + i * 0.12, type: 'spring', stiffness: 260, damping: 16 },
})

function Row({ icon: Icon, label, children, i }) {
  return (
    <motion.div {...pop(i)} className="flex items-center gap-3 text-sm">
      <span className="flex w-24 shrink-0 items-center gap-1.5 text-xs font-semibold text-muted">
        <Icon size={13} /> {label}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </motion.div>
  )
}

export default function InsightPreview() {
  const r = RESULT
  return (
    <div className="card overflow-hidden">
      <div className="border-b border-line bg-cream p-5">
        <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-muted uppercase">
          <MessageSquareText size={13} /> Raw public comment
        </p>
        <p className="mt-2 leading-relaxed">“{SAMPLE}”</p>
      </div>

      <div className="relative flex justify-center">
        <motion.span
          className="absolute -top-4 grid size-8 place-items-center rounded-full border border-line bg-white text-blue shadow-soft"
          initial={{ y: -6, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 }}
        >
          <ArrowDown size={16} />
        </motion.span>
      </div>

      <div className="space-y-3 p-5 pt-7">
        <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-blue uppercase">
          <Sparkles size={13} /> Structured insight
        </p>
        <Row icon={HeartPulse} label="Sentiment" i={0}>
          <SentimentBadge value={r.sentiment} confidence={r.confidence} />
        </Row>
        <Row icon={Gavel} label="Opinion" i={1}>
          <span className="chip bg-tint-purple">{r.opinion}</span>
          {r.emotion !== 'Neutral' && <span className="chip bg-tint-amber">{r.emotion}</span>}
        </Row>
        <Row icon={Languages} label="Language" i={2}>
          <span className="chip bg-tint-blue">{r.language.label}</span>
        </Row>
        <Row icon={Tag} label="Keywords" i={3}>
          {r.keywords.slice(0, 5).map((k) => (
            <span key={k} className="chip bg-white font-medium">{k}</span>
          ))}
        </Row>
      </div>
    </div>
  )
}
