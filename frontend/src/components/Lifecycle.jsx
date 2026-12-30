import { motion } from 'framer-motion'
import { Check } from 'lucide-react'

export const STAGES = [
  { key: 'draft', label: 'Draft' },
  { key: 'review', label: 'Review' },
  { key: 'published', label: 'Public Participation' },
  { key: 'closing', label: 'Closing' },
  { key: 'closed', label: 'Closed' },
  { key: 'analysis', label: 'AI Analysis & Review' },
  { key: 'outcome_published', label: 'Outcome Published' },
]

export default function Lifecycle({ status }) {
  const current = status === 'archived' ? STAGES.length : STAGES.findIndex((s) => s.key === status)
  return (
    <ol className="flex gap-1 overflow-x-auto pb-2">
      {STAGES.map((s, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={s.key} className="flex min-w-[7.5rem] flex-1 flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={`h-0.5 flex-1 ${i === 0 ? 'opacity-0' : i <= current ? 'bg-ink' : 'bg-ink/20'}`} />
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.07, type: 'spring', stiffness: 260 }}
                className={`grid size-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold ${
                  active ? 'border-ink bg-gold' : done ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted'
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : i + 1}
              </motion.span>
              <span className={`h-0.5 flex-1 ${i === STAGES.length - 1 ? 'opacity-0' : i < current ? 'bg-ink' : 'bg-ink/20'}`} />
            </div>
            <span className={`mt-2 text-xs ${active ? 'font-bold' : 'text-muted'}`}>{s.label}</span>
          </li>
        )
      })}
    </ol>
  )
}
