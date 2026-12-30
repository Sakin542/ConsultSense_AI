import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, ArrowUpRight, Megaphone, Lock, Bot, UserCheck, Landmark, MessageSquareText,
  EyeOff, Layers, History, ShieldCheck, Sparkles, ListChecks, Scale, XCircle, Quote,
} from 'lucide-react'
import { consultationService, publicService } from '../services'
import { useAsync } from '../hooks'
import { Reveal, Stagger, item } from '../components/ui/Motion'
import { ProvenanceBadge } from '../components/ui/Badges'
import SentimentBar from '../components/SentimentBar'
import { LiveFeedPanel } from '../components/live/LivePanels'
import { HandNote } from '../components/ui/Decor'

const ease = [0.22, 1, 0.36, 1]

// Where each consultation status sits on the public journey.
const STAGES = [
  { key: 'open', label: 'Open for comments', icon: Megaphone, tone: 'bg-tint-green text-pos', statuses: ['published', 'closing'] },
  { key: 'closed', label: 'Closed', icon: Lock, tone: 'bg-tint-gray text-muted', statuses: ['closed'] },
  { key: 'analysis', label: 'AI analysis', icon: Bot, tone: 'bg-tint-purple text-plum', statuses: ['analysis'] },
  { key: 'outcome', label: 'Outcome published', icon: Landmark, tone: 'bg-tint-amber text-mix-text', statuses: ['outcome_published', 'archived'] },
]
const stageIndex = (status) => STAGES.findIndex((s) => s.statuses.includes(status))

const LAYERS = [
  { kind: 'original', icon: MessageSquareText, title: 'Your words, untouched', text: 'Every comment is stored exactly as it was written — never edited, summarised over or deleted for disagreeing.' },
  { kind: 'ai', icon: Bot, title: 'AI reads and sorts', text: 'Sentiment, topics and suggestions are detected automatically, each with a confidence score and model version.' },
  { kind: 'human', icon: UserCheck, title: 'People check the AI', text: 'Uncertain results go to trained reviewers, who confirm or correct them. Every correction is logged.' },
  { kind: 'official', icon: Landmark, title: 'The institution answers', text: 'The final decision is published here with what changed because of public feedback, and why.' },
]

const PROMISES = [
  { icon: EyeOff, title: 'No identities exposed', text: 'Public results never show who said what. Anonymous comments stay anonymous.' },
  { icon: Layers, title: 'Aggregated results only', text: 'You see trends across many voices, never a profile of a single person.' },
  { icon: History, title: 'Every change on record', text: 'When a reviewer corrects the AI, the original label and the correction are both kept.' },
]

const HERO_PROMISES = [
  { icon: MessageSquareText, label: 'Every comment kept', tone: 'text-blue' },
  { icon: ShieldCheck, label: 'AI checked by people', tone: 'text-pos' },
  { icon: Landmark, label: 'Decisions published', tone: 'text-mix-text' },
]

function Hero({ list }) {
  const photos = list.filter((c) => c.image).slice(0, 3)
  return (
    <section className="relative overflow-hidden rounded-4xl bg-linear-to-br from-tint-blue via-white to-tint-green px-6 py-12 sm:px-12 lg:py-16">
      <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
          <p className="eyebrow">Public transparency</p>
          <h1 className="mt-3 text-5xl leading-[1.02] font-extrabold sm:text-6xl">
            Open by default.
            <br />
            <span className="text-blue">Accountable</span> by design.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink/75">
            Follow every consultation from the first comment to the final decision — and see exactly how public feedback
            changed the outcome.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {HERO_PROMISES.map(({ icon: Icon, label, tone }, i) => (
              <motion.span
                key={label}
                className="inline-flex items-center gap-2 rounded-full border border-white bg-white/80 px-4 py-2 text-sm font-semibold shadow-soft backdrop-blur-sm"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.1, ease }}
              >
                <Icon size={17} className={tone} /> {label}
              </motion.span>
            ))}
          </div>
        </motion.div>

        <div className="relative mx-auto h-72 w-full max-w-md sm:h-96">
          {photos.map((c, i) => (
            <motion.figure
              key={c.id}
              className="absolute w-44 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lift sm:w-64"
              style={{ top: ['4%', '30%', '52%'][i], left: ['2%', '38%', '8%'][i], zIndex: i }}
              initial={{ opacity: 0, y: 40, rotate: 0 }}
              animate={{ opacity: 1, y: 0, rotate: [-6, 5, -2][i] }}
              transition={{ duration: 0.7, delay: 0.2 + i * 0.15, ease }}
              whileHover={{ scale: 1.04, rotate: 0, zIndex: 10 }}
            >
              <img src={c.image} alt="" className="h-28 w-full object-cover sm:h-40" />
              <figcaption className="truncate px-3 py-2 text-xs font-semibold">{c.title}</figcaption>
            </motion.figure>
          ))}
          <HandNote rotate={-8} className="absolute -top-2 right-0 hidden sm:block">
            Every voice,<br />on the record.
          </HandNote>
        </div>
      </div>
    </section>
  )
}

function Journey({ counts, active, onSelect }) {
  return (
    <section className="mt-20">
      <Reveal className="text-center">
        <p className="eyebrow">The consultation journey</p>
        <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Where every consultation stands</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted">Pick a stage to see the consultations in it.</p>
      </Reveal>
      <div className="relative mt-10">
        <div className="absolute top-8 right-[12%] left-[12%] hidden h-0.5 bg-linear-to-r from-blue/30 via-pos/40 to-mix/40 md:block" aria-hidden="true" />
        <Stagger className="relative grid grid-cols-2 gap-4 md:grid-cols-4">
          {STAGES.map((s, i) => {
            const on = active === s.key
            return (
              <motion.button
                key={s.key}
                variants={item}
                onClick={() => onSelect(on ? null : s.key)}
                aria-pressed={on}
                className="group flex flex-col items-center text-center"
              >
                <span
                  className={`relative grid size-16 place-items-center rounded-full border-4 border-white shadow-soft transition-transform group-hover:-translate-y-1 ${s.tone} ${
                    on ? 'ring-4 ring-ink' : ''
                  }`}
                >
                  <s.icon size={24} />
                  <span className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-ink text-xs font-bold text-white">
                    {counts[s.key] ?? 0}
                  </span>
                </span>
                <span className="mt-3 text-xs font-semibold text-muted">Step {i + 1}</span>
                <span className={`font-display text-sm font-bold ${on ? 'text-blue' : ''}`}>{s.label}</span>
              </motion.button>
            )
          })}
        </Stagger>
      </div>
    </section>
  )
}

function StageTrack({ status }) {
  const at = stageIndex(status)
  return (
    <div className="flex items-center gap-1" aria-label={`Stage ${at + 1} of ${STAGES.length}: ${STAGES[at]?.label}`}>
      {STAGES.map((s, i) => (
        <span key={s.key} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-blue' : 'bg-tint-gray'}`} />
      ))}
    </div>
  )
}

function RecordCard({ c }) {
  const stage = STAGES[stageIndex(c.status)]
  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.25 }}
      className="card card-hover group relative flex flex-col overflow-hidden"
    >
      <div className="relative h-36 overflow-hidden">
        <img src={c.image} alt="" loading="lazy" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute inset-0 bg-linear-to-t from-ink/70 via-ink/10 to-transparent" />
        <span className={`chip absolute top-3 left-3 border-transparent ${stage?.tone}`}>
          {stage && <stage.icon size={12} />} {stage?.label}
        </span>
        <p className="absolute right-3 bottom-2 left-3 text-xs font-medium text-white/90">{c.organization}</p>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="leading-snug font-bold">{c.title}</h3>
        <div className="mt-3"><StageTrack status={c.status} /></div>
        <div className="mt-4">
          <SentimentBar sentiment={c.sentiment} height="h-2" />
        </div>
        <div className="mt-auto flex items-center justify-between pt-4 text-xs text-muted">
          <span>{c.participants.toLocaleString()} people · {c.commentsCount.toLocaleString()} comments</span>
          <Link
            to={`/consultations/${c.id}`}
            aria-label={`Open ${c.title}`}
            className="grid size-8 place-items-center rounded-full bg-tint-blue text-blue transition-colors after:absolute after:inset-0 group-hover:bg-blue group-hover:text-white"
          >
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </motion.article>
  )
}

const PREVIEW = 8

function PublicRecord({ list, active, onClear }) {
  const [expanded, setExpanded] = useState(false)
  const matching = active ? list.filter((c) => STAGES.find((s) => s.key === active).statuses.includes(c.status)) : list
  const shown = expanded ? matching : matching.slice(0, PREVIEW)
  const label = STAGES.find((s) => s.key === active)?.label
  return (
    <section className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold">The public record</h2>
          <p className="text-sm text-muted">
            {active ? `${matching.length} consultation${matching.length === 1 ? '' : 's'} at “${label}”` : `All ${list.length} consultations`} ·
            sentiment is AI-generated and aggregated
          </p>
        </div>
        {active && (
          <button onClick={onClear} className="chip bg-white px-3 py-1.5 text-sm hover:bg-cream">Show all stages ✕</button>
        )}
      </div>
      <motion.div layout className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <AnimatePresence>
          {shown.map((c) => <RecordCard key={c.id} c={c} />)}
        </AnimatePresence>
      </motion.div>
      {matching.length > PREVIEW && (
        <div className="mt-8 text-center">
          <button onClick={() => setExpanded((e) => !e)} className="btn btn-ghost text-sm">
            {expanded ? 'Show fewer' : `Show all ${matching.length} consultations`}
          </button>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {[['Positive', '#138a72'], ['Neutral', '#9aa0ac'], ['Mixed', '#c98a12'], ['Negative', '#e0412f']].map(([l, col]) => (
          <span key={l} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: col }} />{l}</span>
        ))}
      </div>
    </section>
  )
}

const REPORT_PARTS = [
  { icon: Quote, tone: 'bg-tint-blue text-blue', title: 'What people said', text: 'The main themes raised, in the words participants used — not just a positive or negative score.' },
  { icon: Scale, tone: 'bg-tint-purple text-plum', title: 'Where people agreed — and didn’t', text: 'Points of broad agreement alongside the disagreements and minority views worth hearing.' },
  { icon: ListChecks, tone: 'bg-tint-green text-pos', title: 'What changed', text: 'The concrete changes the institution made to its plan because of public feedback.' },
  { icon: XCircle, tone: 'bg-tint-red text-neg', title: 'What didn’t — and why', text: 'Suggestions that were not adopted, with a plain explanation of the reason.' },
]

const LIVE_EVERY = 30000

/** Aggregated numbers over published comments, next to the newest ones. */
function PublicNumbers({ facts }) {
  const [live, setLive] = useState([])
  useEffect(() => {
    let alive = true
    const load = () => !document.hidden && publicService.live().then((items) => alive && setLive(items)).catch(() => {})
    load()
    const timer = setInterval(load, LIVE_EVERY)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [])
  const { kpis, sentimentSplit, topics, concerns, suggestions } = facts
  const sentiment = Object.fromEntries(sentimentSplit.map((s) => [s.key, s.value]))
  return (
    <section className="mt-24">
      <Reveal className="text-center">
        <p className="eyebrow">Open numbers</p>
        <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">What the public is saying</h2>
      </Reveal>
      <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div className="card space-y-6 p-6">
          <dl className="grid grid-cols-3 gap-4 text-center">
            {[['Consultations', kpis.consultations], ['Comments', kpis.comments], ['Participants', kpis.participants]].map(([label, value]) => (
              <div key={label}><dd className="font-display text-3xl font-extrabold tabular-nums">{value.toLocaleString()}</dd><dt className="text-sm text-muted">{label}</dt></div>
            ))}
          </dl>
          <SentimentBar sentiment={sentiment} showLegend />
          {topics.length > 0 && <div><p className="font-semibold">Most discussed topics</p><div className="mt-2 flex flex-wrap gap-2">{topics.slice(0, 8).map((t) => <span key={t.name} className="chip bg-peach">{t.name} · {t.count}</span>)}</div></div>}
          {concerns.length > 0 && <div><p className="font-semibold">Common concerns</p><div className="mt-2 flex flex-wrap gap-2">{concerns.map((c) => <span key={c.text} className="chip bg-tint-red">{c.text} · {c.count}</span>)}</div></div>}
          {suggestions.length > 0 && <div><p className="font-semibold">Accepted suggestions</p><ul className="mt-2 list-inside list-disc text-sm">{suggestions.map((s) => <li key={s}>{s}</li>)}</ul></div>}
        </div>
        {live.length > 0 && <LiveFeedPanel items={live} />}
      </div>
    </section>
  )
}

function OutcomeReport({ consultation }) {
  return (
    <section className="mt-24">
      <Reveal className="text-center">
        <p className="eyebrow">Published outcomes</p>
        <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">You said. We listened.</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted">Every consultation ends with a public outcome report. Here is what each one tells you.</p>
      </Reveal>
      <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal className="relative min-h-80 overflow-hidden rounded-4xl shadow-lift">
          {consultation?.image && <img src={consultation.image} alt="" className="absolute inset-0 size-full object-cover" />}
          <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/40 to-ink/5" />
          <div className="relative flex h-full flex-col justify-end p-8 text-white">
            <div className="self-start"><ProvenanceBadge kind="official" /></div>
            <p className="mt-4 font-display text-2xl leading-snug font-extrabold sm:text-3xl">
              “Feedback is only meaningful if people can see what happened to it.”
            </p>
            {consultation && (
              <Link
                to={`/consultations/${consultation.id}`}
                className="btn mt-6 self-start border-white bg-white text-sm text-ink hover:-translate-y-0.5"
              >
                <Sparkles size={16} /> See a published outcome
              </Link>
            )}
          </div>
        </Reveal>
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {REPORT_PARTS.map((r, i) => (
            <motion.div key={r.title} variants={item} className="card card-hover relative overflow-hidden p-6">
              <span className="absolute top-4 right-5 font-display text-5xl font-extrabold text-ink/5">{i + 1}</span>
              <span className={`grid size-12 place-items-center rounded-2xl ${r.tone}`}><r.icon size={22} /></span>
              <p className="mt-4 font-display text-lg font-bold">{r.title}</p>
              <p className="mt-1 text-sm text-muted">{r.text}</p>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  )
}

function HonestRecord() {
  return (
    <section className="mt-24">
      <Reveal className="text-center">
        <p className="eyebrow">How the record stays honest</p>
        <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Four layers, always labelled</h2>
        <p className="mx-auto mt-2 max-w-xl text-muted">You can always tell what a person wrote, what the AI inferred, what a reviewer confirmed and what was decided.</p>
      </Reveal>
      <Stagger className="relative mt-12 grid gap-6 md:grid-cols-4">
        <div className="absolute top-7 right-[12%] left-[12%] hidden border-t-2 border-dashed border-line md:block" aria-hidden="true" />
        {LAYERS.map((l, i) => (
          <motion.div key={l.kind} variants={item} className="relative text-center">
            <span className="relative mx-auto grid size-14 place-items-center rounded-2xl border border-line bg-white shadow-soft">
              <l.icon size={24} />
              <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-blue text-xs font-bold text-white">{i + 1}</span>
            </span>
            <div className="mt-4"><ProvenanceBadge kind={l.kind} /></div>
            <p className="mt-3 font-display text-lg font-bold">{l.title}</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted">{l.text}</p>
          </motion.div>
        ))}
      </Stagger>
    </section>
  )
}

function PrivacyBand() {
  return (
    <Reveal className="mt-24 overflow-hidden rounded-4xl bg-[#141f2e] px-6 py-12 text-white sm:px-12">
      <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <p className="font-display text-xs font-bold tracking-[0.16em] text-[#8fb2f5] uppercase">Our privacy promise</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Transparent about decisions. Private about people.</h2>
          <Link to="/consultations" className="btn mt-8 border-white bg-white text-ink hover:-translate-y-0.5">
            Have your say <ArrowRight size={17} />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
          {PROMISES.map((p) => (
            <div key={p.title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
              <span className="grid size-10 place-items-center rounded-xl bg-white/10"><p.icon size={20} /></span>
              <p className="mt-4 font-display font-bold">{p.title}</p>
              <p className="mt-1 text-sm text-white/65">{p.text}</p>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  )
}

export default function Transparency() {
  const { data: consultations } = useAsync(() => consultationService.list(), [])
  const { data: facts } = useAsync(() => publicService.transparency(), [])
  const outcomes = facts?.outcomes
  const [active, setActive] = useState(null)

  const list = useMemo(() => consultations ?? [], [consultations])
  const counts = useMemo(() => {
    const c = {}
    list.forEach((x) => {
      const s = STAGES[stageIndex(x.status)]
      if (s) c[s.key] = (c[s.key] ?? 0) + 1
    })
    return c
  }, [list])
  const outcome = outcomes?.[0]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Hero list={list} />
      <Journey counts={counts} active={active} onSelect={setActive} />
      {list.length > 0 && <PublicRecord list={list} active={active} onClear={() => setActive(null)} />}
      {facts && <PublicNumbers facts={facts} />}
      <OutcomeReport consultation={list.find((c) => c.id === outcome?.consultationId)} />
      <HonestRecord />
      <PrivacyBand />
    </div>
  )
}
