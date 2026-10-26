import { motion } from 'framer-motion'
import { Smile, Meh, Frown } from 'lucide-react'
import { Leaf } from '../ui/Decor'

/** Sentiment chips shown above the hero illustration. */
function SentimentChips() {
  const chips = [
    { label: 'Positive', icon: Smile, cls: 'bg-tint-green text-pos' },
    { label: 'Neutral', icon: Meh, cls: 'bg-tint-gray text-muted' },
    { label: 'Concerned', icon: Frown, cls: 'bg-tint-red text-neg' },
  ]
  return (
    <div className="flex flex-wrap justify-center gap-2 lg:justify-end">
      {chips.map(({ label, icon: Icon, cls }) => (
        <span key={label} className={`inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-xs font-semibold shadow-soft ${cls}`}>
          <Icon size={14} strokeWidth={2.4} /> {label}
        </span>
      ))}
    </div>
  )
}

export default function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-130">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <SentimentChips />
      </motion.div>

      <motion.div
        // multiply drops the illustration's white backdrop so the hero background shows through
        className="relative mx-auto mt-4 w-[min(440px,100%)] mix-blend-multiply"
        initial={{ opacity: 0, y: 30, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ delay: 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      >
        <img
          src="/images/community-illustration.png"
          alt="Illustration of four residents around a table sharing ideas: better transport and more green spaces"
          className="w-full animate-float"
          style={{ clipPath: 'inset(0 1.5% 1.5% 0)', animationDuration: '8s' }}
        />
      </motion.div>

      <Leaf className="absolute top-16 -right-2 hidden w-12 animate-sway sm:block" />
    </div>
  )
}
