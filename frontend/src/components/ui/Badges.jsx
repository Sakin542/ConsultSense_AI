import { Smile, Frown, Meh, Shuffle, Bot, UserCheck, Landmark, MessageSquareText } from 'lucide-react'

const SENTIMENT = {
  positive: { label: 'Positive', icon: Smile, cls: 'bg-tint-green text-pos' },
  negative: { label: 'Negative', icon: Frown, cls: 'bg-tint-red text-neg' },
  neutral: { label: 'Neutral', icon: Meh, cls: 'bg-tint-gray text-muted' },
  mixed: { label: 'Mixed', icon: Shuffle, cls: 'bg-tint-amber text-mix-text' },
}

export function SentimentBadge({ value, confidence }) {
  const s = SENTIMENT[value] ?? SENTIMENT.neutral
  const Icon = s.icon
  return (
    <span className={`chip ${s.cls}`}>
      <Icon size={13} strokeWidth={2.5} />
      {s.label}
      {confidence != null && <span className="font-normal opacity-80">· {Math.round(confidence * 100)}%</span>}
    </span>
  )
}

const STATUS = {
  draft: 'bg-white',
  review: 'bg-cream',
  published: 'bg-tint-green',
  closing: 'bg-peach',
  closed: 'bg-tint-gray',
  analysis: 'bg-tint-blue',
  outcome_published: 'bg-gold',
  archived: 'bg-tint-gray',
}

export const STATUS_LABEL = {
  draft: 'Draft',
  review: 'In Review',
  published: 'Open',
  closing: 'Closing Soon',
  closed: 'Closed',
  analysis: 'AI Analysis',
  outcome_published: 'Outcome Published',
  archived: 'Archived',
}

export function StatusBadge({ status }) {
  return <span className={`chip ${STATUS[status] ?? 'bg-white'}`}>{STATUS_LABEL[status] ?? status}</span>
}

/** Provenance label — keeps original, AI, human-reviewed and official data visibly distinct. */
const PROVENANCE = {
  original: { label: 'Original comment', icon: MessageSquareText, cls: 'bg-white' },
  ai: { label: 'AI-generated', icon: Bot, cls: 'bg-tint-blue' },
  human: { label: 'Human-reviewed', icon: UserCheck, cls: 'bg-tint-green' },
  official: { label: 'Official outcome', icon: Landmark, cls: 'bg-gold' },
}

export function ProvenanceBadge({ kind }) {
  const p = PROVENANCE[kind]
  const Icon = p.icon
  return (
    <span className={`chip ${p.cls}`}>
      <Icon size={13} strokeWidth={2.5} />
      {p.label}
    </span>
  )
}

export function Tag({ children, className = '' }) {
  return <span className={`chip bg-cream font-medium ${className}`}>{children}</span>
}
