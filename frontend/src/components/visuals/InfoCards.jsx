// Explanatory side cards used as page illustrations. They describe how the platform works,
// so they carry no sample data, names or figures.
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  MessageSquare, Languages, Sparkles, Layers, UserCheck, Lock, ArrowUpRight, Compass, Eye, UserPlus,
  Bot, Check, FileText, Search, Smile, Brain, Gavel, HelpCircle, Lightbulb, ListChecks, Route, ScrollText,
} from 'lucide-react'
import { IconBubble } from '../ui/Decor'

const ease = [0.22, 1, 0.36, 1]

function Shell({ children, className = '' }) {
  return <div className={`rounded-2xl border border-line bg-white p-5 text-ink shadow-soft ${className}`}>{children}</div>
}

function Title({ icon: Icon, children }) {
  return (
    <p className="mb-4 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-muted uppercase">
      <Icon size={13} strokeWidth={2.5} /> {children}
    </p>
  )
}

/** Vertical list of icon + text rows that fade in one after another. */
function Steps({ rows, connected = false }) {
  return (
    <ol className="space-y-3">
      {rows.map(([icon, tone, title, text], i) => (
        <motion.li
          key={title}
          className="relative flex gap-3"
          initial={{ opacity: 0, x: -8 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15 + i * 0.12, duration: 0.4, ease }}
        >
          {connected && i < rows.length - 1 && (
            <span className="absolute top-9 bottom-[-0.75rem] left-4 w-px bg-line" aria-hidden="true" />
          )}
          <IconBubble icon={icon} tone={tone} size="size-8" iconSize={15} />
          <div className="min-w-0 pt-1 leading-snug">
            <p className="text-sm font-semibold">{title}</p>
            {text && <p className="text-xs text-muted">{text}</p>}
          </div>
        </motion.li>
      ))}
    </ol>
  )
}

export function CommentJourneyCard({ className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={Route}>What happens to a comment</Title>
      <Steps
        connected
        rows={[
          [MessageSquare, 'blue', 'Submitted', 'Kept exactly as written'],
          [Languages, 'purple', 'Language detected', 'English, Bengali or mixed'],
          [Sparkles, 'amber', 'Analysed', 'Sentiment, emotion, opinion and topics'],
          [Layers, 'green', 'Grouped', 'Joined with similar ideas'],
          [UserCheck, 'red', 'Reviewed', 'Uncertain results checked by a person'],
        ]}
      />
    </Shell>
  )
}

export function QuickLinksCard({ className = '' }) {
  const links = [
    [Search, 'blue', 'Browse open consultations', '/consultations'],
    [Eye, 'green', 'See public outcomes', '/transparency'],
    [UserPlus, 'purple', 'Create a free account', '/register'],
  ]
  return (
    <Shell className={className}>
      <Title icon={Compass}>Explore the platform</Title>
      <div className="space-y-2">
        {links.map(([icon, tone, label, to], i) => (
          <motion.div
            key={to}
            initial={{ opacity: 0, x: -8 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 + i * 0.12, duration: 0.4, ease }}
          >
            <Link
              to={to}
              className="group flex items-center gap-3 rounded-xl border border-line bg-cream px-3 py-2.5 transition-colors hover:border-blue hover:bg-tint-blue"
            >
              <IconBubble icon={icon} tone={tone} size="size-8" iconSize={15} />
              <span className="flex-1 text-sm font-semibold">{label}</span>
              <ArrowUpRight size={16} className="text-muted transition-colors group-hover:text-blue" />
            </Link>
          </motion.div>
        ))}
      </div>
    </Shell>
  )
}

export function SignalsCard({ className = '' }) {
  const signals = [
    [Smile, 'Sentiment'],
    [Brain, 'Emotion'],
    [Gavel, 'Opinion'],
    [Layers, 'Topics'],
    [Lightbulb, 'Suggestions'],
    [HelpCircle, 'Questions'],
  ]
  return (
    <Shell className={className}>
      <Title icon={Sparkles}>One comment, many signals</Title>
      <div className="flex flex-wrap gap-1.5">
        {signals.map(([Icon, label], i) => (
          <motion.span
            key={label}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-cream px-2.5 py-1 text-xs font-semibold"
            initial={{ scale: 0 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 + i * 0.08, type: 'spring', stiffness: 300 }}
          >
            <Icon size={12} strokeWidth={2.4} /> {label}
          </motion.span>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted">Read together, not as a single positive-or-negative score.</p>
    </Shell>
  )
}

export function ReviewLoopCard({ className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={UserCheck}>Human in the loop</Title>
      <Steps
        connected
        rows={[
          [Bot, 'purple', 'AI proposes', 'With confidence and key terms'],
          [UserCheck, 'amber', 'Reviewer confirms or corrects', 'Every change is recorded'],
          [Check, 'green', 'Validated result is reported', 'Clearly labelled as human-reviewed'],
        ]}
      />
    </Shell>
  )
}

export function TakePartCard({ className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={ListChecks}>How to take part</Title>
      <Steps
        connected
        rows={[
          [Search, 'blue', 'Pick an open consultation'],
          [FileText, 'purple', 'Read the proposal'],
          [MessageSquare, 'green', 'Share your view', 'In English, Bengali or both'],
        ]}
      />
    </Shell>
  )
}

export function CommentTipsCard({ className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={Lightbulb}>Tips for a useful comment</Title>
      <Steps
        rows={[
          [ListChecks, 'blue', 'Be specific', 'Say what should change and why'],
          [Languages, 'purple', 'Use your own language', 'English, Bengali or a mix'],
          [Lock, 'green', 'Comment anonymously', 'If you prefer not to be named'],
        ]}
      />
    </Shell>
  )
}

export function PublicRecordCard({ className = '' }) {
  return (
    <Shell className={className}>
      <Title icon={ScrollText}>What this page shows</Title>
      <Steps
        rows={[
          [Layers, 'blue', 'Aggregated insights', 'Never individual identities'],
          [UserCheck, 'green', 'Human-reviewed results', 'Labelled apart from raw AI output'],
          [Gavel, 'amber', 'Official outcomes', 'What was decided, and why'],
        ]}
      />
    </Shell>
  )
}
