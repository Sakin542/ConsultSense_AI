import { Sparkle } from 'lucide-react'

const WORDS = ['Sentiment', 'Emotion', 'Opinion', 'Topics', 'Keywords', 'Entities', 'Concerns', 'Suggestions', 'Questions', 'Consensus', 'Trends', 'Summaries']

export default function Marquee() {
  const row = [...WORDS, ...WORDS]
  return (
    <div className="overflow-hidden border-y border-line bg-ink py-2 text-white" aria-hidden="true">
      <div className="flex w-max animate-marquee gap-8 font-display text-base font-semibold sm:text-lg">
        {row.map((w, i) => (
          <span key={i} className="flex items-center gap-8">
            {w} <Sparkle size={16} className="fill-white text-white" />
          </span>
        ))}
      </div>
    </div>
  )
}
