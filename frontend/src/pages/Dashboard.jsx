import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
  BarChart, Bar, PieChart, Pie, Cell, LabelList,
} from 'recharts'
import {
  Landmark, MessageSquare, Bot, Users, UserCheck, Clock, AlertTriangle, TrendingUp, TrendingDown, Minus,
  Check, X, Flag, Download, Loader2, Lightbulb, HelpCircle, ThumbsUp, Split,
} from 'lucide-react'
import { analyticsService } from '../services'
import { useAsync, useCountUp } from '../hooks'
import { useAuth } from '../context/AuthContext'
import { SENTIMENT_COLORS } from '../components/SentimentBar'
import { SentimentBadge, ProvenanceBadge } from '../components/ui/Badges'

const AXIS = { stroke: '#9aa0ac', fontSize: 12, tickLine: false, axisLine: false }
const TABS = ['Overview', 'Intelligence', 'Review Queue', 'Models']

function Kpi({ icon: Icon, label, value, accent }) {
  const [ref, v] = useCountUp(value)
  return (
    <motion.div ref={ref} whileHover={{ y: -4 }} className="card p-5">
      <span className={`grid size-10 place-items-center rounded-xl border border-line ${accent}`}>
        <Icon size={18} />
      </span>
      <p className="mt-4 font-display text-3xl font-bold tabular-nums">{Math.round(v).toLocaleString()}</p>
      <p className="text-sm text-muted">{label}</p>
    </motion.div>
  )
}

function Panel({ title, subtitle, children, className = '', action }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className={`card p-5 sm:p-6 ${className}`}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">{title}</h3>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  )
}

function Legend({ items }) {
  return (
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map(([label, color, dashed]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span
            className="w-4"
            style={dashed ? { borderTop: `3px dashed ${color}` } : { background: color, height: 3, borderRadius: 9999 }}
          />{' '}
          {label}
        </span>
      ))}
    </div>
  )
}

function Overview({ d }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Kpi icon={Landmark} label="Consultations" value={d.kpis.consultations} accent="bg-peach" />
        <Kpi icon={MessageSquare} label="Comments" value={d.kpis.comments} accent="bg-cream" />
        <Kpi icon={Bot} label="AI predictions" value={d.kpis.predictions} accent="bg-tint-blue" />
        <Kpi icon={Users} label="Participants" value={d.kpis.participants} accent="bg-gold" />
        <Kpi icon={UserCheck} label="Human-reviewed" value={d.kpis.reviewed} accent="bg-tint-green" />
        <Kpi icon={Clock} label="Awaiting review" value={d.kpis.pendingReview} accent="bg-tint-red" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Sentiment trend" subtitle="Daily comments by sentiment · last 14 days">
          <Legend items={[['Positive', SENTIMENT_COLORS.positive], ['Neutral', SENTIMENT_COLORS.neutral], ['Negative', SENTIMENT_COLORS.negative, true]]} />
          <div className="h-72">
            <ResponsiveContainer>
              <LineChart data={d.trend} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#eef0f3" vertical={false} />
                <XAxis dataKey="day" {...AXIS} interval="preserveStartEnd" minTickGap={24} />
                <YAxis {...AXIS} />
                <Tooltip cursor={{ stroke: '#111827', strokeDasharray: '4 4' }} />
                <ReferenceLine x="Oct 21" stroke="#111827" strokeDasharray="3 3" label={{ value: 'Anomaly', position: 'insideTopRight', fontSize: 11, fill: '#111827' }} />
                {['positive', 'neutral', 'negative'].map((k) => (
                  <Line
                    key={k}
                    type="monotone"
                    dataKey={k}
                    name={k[0].toUpperCase() + k.slice(1)}
                    stroke={SENTIMENT_COLORS[k]}
                    strokeWidth={2}
                    strokeDasharray={k === 'negative' ? '6 4' : undefined}
                    dot={false}
                    activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }}
                    animationDuration={1200}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Sentiment split" subtitle="All consultations · AI-generated">
          <div className="h-56">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={d.sentimentSplit} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="90%" paddingAngle={2} stroke="#fff" strokeWidth={2}>
                  {d.sentimentSplit.map((s) => <Cell key={s.key} fill={SENTIMENT_COLORS[s.key]} />)}
                </Pie>
                <Tooltip formatter={(v) => `${v}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-2 text-sm">
            {d.sentimentSplit.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className="size-3 rounded-full" style={{ background: SENTIMENT_COLORS[s.key] }} />
                {s.name} <b className="ml-auto tabular-nums">{s.value}%</b>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel title="Anomalies detected" subtitle="Unusual patterns flagged for investigation">
        <div className="grid gap-4 md:grid-cols-2">
          {d.anomalies.map((a) => (
            <div key={a.title} className={`flex gap-3 rounded-xl border border-line p-4 ${a.severity === 'serious' ? 'bg-tint-red' : 'bg-tint-amber'}`}>
              <AlertTriangle className="mt-0.5 shrink-0" size={20} />
              <div>
                <p className="font-display font-bold">{a.title} <span className="text-sm font-normal text-muted">· {a.day}</span></p>
                <p className="text-sm">{a.detail}</p>
                <p className="mt-1 text-xs font-semibold tracking-wide uppercase">{a.severity}</p>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}

const TrendIcon = ({ t }) =>
  t === 'up' ? <TrendingUp size={16} className="text-rose" /> : t === 'down' ? <TrendingDown size={16} className="text-pos" /> : <Minus size={16} className="text-muted" />

function GroupList({ icon: Icon, title, items, accent }) {
  const max = Math.max(...items.map((i) => i.count))
  return (
    <Panel title={<span className="flex items-center gap-2"><Icon size={18} /> {title}</span>} subtitle="Grouped by semantic similarity">
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.text}>
            <div className="flex justify-between gap-3 text-sm">
              <span>{i.text}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {i.count.toLocaleString()}
                {'answered' in i && (
                  <span className={`ml-2 chip py-0 ${i.answered ? 'bg-tint-green' : 'bg-tint-red'}`}>{i.answered ? 'Answered' : 'Open'}</span>
                )}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-tint-gray">
              <motion.div className={`h-full rounded-full ${accent}`} initial={{ width: 0 }} animate={{ width: `${(i.count / max) * 100}%` }} transition={{ duration: 0.8 }} />
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Intelligence({ d }) {
  const maxKw = Math.max(...d.keywords.map((k) => k[1]))
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Topic intelligence" subtitle="Comment volume and sentiment per topic">
          <div className="overflow-x-auto">
            <table className="w-full min-w-110 text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
                  <th className="pb-2">Topic</th><th className="pb-2 text-right">Comments</th><th className="pb-2 pl-4">Positive / Negative</th><th className="pb-2">Trend</th>
                </tr>
              </thead>
              <tbody>
                {d.topics.map((t) => (
                  <tr key={t.name} className="border-b border-line last:border-0">
                    <td className="py-3 font-semibold">{t.name}</td>
                    <td className="py-3 text-right tabular-nums">{t.count.toLocaleString()}</td>
                    <td className="py-3 pl-4">
                      <div className="flex h-2.5 w-36 gap-0.5 overflow-hidden rounded-full bg-tint-gray">
                        <div style={{ width: `${t.positive}%`, background: SENTIMENT_COLORS.positive }} />
                        <div className="flex-1" />
                        <div style={{ width: `${t.negative}%`, background: SENTIMENT_COLORS.negative }} />
                      </div>
                      <span className="text-xs text-muted tabular-nums">{t.positive}% / {t.negative}%</span>
                    </td>
                    <td className="py-3"><TrendIcon t={t.trend} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Emotion distribution" subtitle="Comments by dominant emotion">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={d.emotions} layout="vertical" margin={{ top: 0, right: 48, left: 8, bottom: 0 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={110} {...AXIS} />
                <Tooltip cursor={{ fill: '#f4f6f9' }} />
                <Bar dataKey="value" name="Comments" fill="#138a72" radius={[0, 4, 4, 0]} barSize={18} animationDuration={1000}>
                  <LabelList dataKey="value" position="right" fontSize={12} fill="#6b7280" formatter={(v) => v.toLocaleString()} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Opinion classification" subtitle="Share of comments (%)">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={d.opinions} margin={{ top: 20, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid stroke="#eef0f3" vertical={false} />
                <XAxis dataKey="name" {...AXIS} interval={0} angle={-25} textAnchor="end" height={60} fontSize={11} />
                <YAxis {...AXIS} />
                <Tooltip cursor={{ fill: '#f4f6f9' }} formatter={(v) => `${v}%`} />
                <Bar dataKey="value" name="Share" fill="#4c6ed1" radius={[4, 4, 0, 0]} barSize={26}>
                  <LabelList dataKey="value" position="top" fontSize={11} fill="#6b7280" formatter={(v) => `${v}%`} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Keyword cloud" subtitle="Size reflects frequency">
          <div className="flex min-h-64 flex-wrap content-center items-center justify-center gap-x-4 gap-y-2">
            {d.keywords.map(([w, n], i) => (
              <motion.span
                key={w}
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
                whileHover={{ scale: 1.15, rotate: -3 }}
                className="cursor-default font-display font-bold"
                style={{ fontSize: `${0.85 + (n / maxKw) * 1.6}rem`, color: n / maxKw > 0.7 ? '#111827' : '#6b7280' }}
                title={`${n} mentions`}
              >
                {w}
              </motion.span>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <GroupList icon={AlertTriangle} title="Top concerns" items={d.concerns} accent="bg-neg" />
        <GroupList icon={Lightbulb} title="Top suggestions" items={d.suggestions} accent="bg-pos" />
        <GroupList icon={HelpCircle} title="Questions" items={d.questions} accent="bg-blue" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Panel title={<span className="flex items-center gap-2"><ThumbsUp size={18} /> Areas of agreement</span>}>
          <ul className="space-y-2">
            {d.consensus.agreement.map((a) => <li key={a} className="flex gap-2"><Check size={18} className="shrink-0 text-pos" /> {a}</li>)}
          </ul>
        </Panel>
        <Panel title={<span className="flex items-center gap-2"><Split size={18} /> Areas of disagreement</span>}>
          <ul className="space-y-2">
            {d.consensus.disagreement.map((a) => <li key={a} className="flex gap-2"><X size={18} className="shrink-0 text-neg" /> {a}</li>)}
          </ul>
        </Panel>
      </div>
    </div>
  )
}

function ReviewQueue({ items }) {
  const [queue, setQueue] = useState(items)
  const [done, setDone] = useState([])
  const [correcting, setCorrecting] = useState(null)

  const resolve = (item, action, finalLabel = item.prediction) => {
    setQueue((q) => q.filter((x) => x.id !== item.id))
    setDone((d) => [{ ...item, action, finalLabel }, ...d])
    setCorrecting(null)
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <Panel title="Low-confidence predictions" subtitle="AI results below 70% confidence are routed to people">
        <ul className="space-y-4">
          <AnimatePresence>
            {queue.map((item) => (
              <motion.li
                key={item.id}
                layout
                exit={{ opacity: 0, x: 60, transition: { duration: 0.25 } }}
                className="rounded-xl border border-line bg-cream p-4"
              >
                <p className="leading-relaxed">“{item.text}”</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <SentimentBadge value={item.prediction} confidence={item.confidence} />
                  <span className="chip bg-white font-medium">{item.reason}</span>
                </div>
                {correcting === item.id ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {['positive', 'neutral', 'mixed', 'negative'].map((s) => (
                      <button key={s} onClick={() => resolve(item, 'Corrected', s)} className="chip bg-white capitalize hover:bg-peach">
                        {s}
                      </button>
                    ))}
                    <button onClick={() => setCorrecting(null)} className="text-sm underline">Cancel</button>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button onClick={() => resolve(item, 'Approved')} className="btn btn-dark px-4 py-1.5 text-sm"><Check size={15} /> Approve</button>
                    <button onClick={() => setCorrecting(item.id)} className="btn btn-ghost px-4 py-1.5 text-sm">Correct</button>
                    <button onClick={() => resolve(item, 'Flagged as AI error')} className="btn btn-ghost px-4 py-1.5 text-sm"><Flag size={15} /> Flag</button>
                  </div>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
          {!queue.length && (
            <div className="grid place-items-center py-10 text-center">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 260 }}
                className="grid size-16 place-items-center rounded-full border border-line bg-tint-green"
              >
                <Check size={30} strokeWidth={3} className="text-pos" />
              </motion.span>
              <p className="mt-3 font-display text-lg font-bold">Queue cleared — great work!</p>
            </div>
          )}
        </ul>
      </Panel>

      <Panel title="Review history" subtitle="This session">
        {!done.length && <p className="text-sm text-muted">Approved or corrected items will appear here.</p>}
        <ul className="space-y-3">
          <AnimatePresence>
            {done.map((d) => (
              <motion.li key={d.id} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-line p-3 text-sm">
                <p className="line-clamp-1 text-muted">{d.text}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <ProvenanceBadge kind="human" />
                  <span className="font-semibold">{d.action}</span>
                  <span className="capitalize text-muted">→ {d.finalLabel}</span>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </Panel>
    </div>
  )
}

function Models({ models }) {
  return (
    <Panel title="AI model evaluation" subtitle="Held-out test set metrics per deployed model">
      <div className="overflow-x-auto">
        <table className="w-full min-w-140 text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
              <th className="pb-2">Model</th><th className="pb-2">Version</th><th className="pb-2">Accuracy</th><th className="pb-2">F1 score</th><th className="pb-2 text-right">Latency</th>
            </tr>
          </thead>
          <tbody>
            {models.map((m, i) => (
              <tr key={m.name} className="border-b border-line last:border-0">
                <td className="py-4 font-display font-bold">{m.name}</td>
                <td className="py-4"><code className="rounded bg-cream px-2 py-0.5 text-xs">{m.version}</code></td>
                {[m.accuracy, m.f1].map((v, j) => (
                  <td key={j} className="py-4">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-tint-gray">
                        <motion.div
                          className="h-full rounded-full bg-pos"
                          initial={{ width: 0 }}
                          animate={{ width: `${v * 100}%` }}
                          transition={{ duration: 0.8, delay: i * 0.08 }}
                        />
                      </div>
                      <span className="tabular-nums">{(v * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                ))}
                <td className="py-4 text-right tabular-nums">{m.latency} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}

export default function Dashboard() {
  const { user } = useAuth()
  const { data, loading } = useAsync(() => analyticsService.overview(), [])
  const [tab, setTab] = useState(() => {
    try {
      return sessionStorage.getItem('cs_tab') || TABS[0]
    } catch {
      return TABS[0]
    }
  })

  useEffect(() => {
    try {
      sessionStorage.setItem('cs_tab', tab)
    } catch {
      /* storage unavailable */
    }
  }, [tab])

  return (
    <div className="mx-auto max-w-7xl">
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Analytics dashboard</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Public feedback insights</h1>
          <p className="mt-2 text-muted">Signed in as {user?.role_label ?? user?.role}. Here is what the public is saying.</p>
        </div>
        <button className="btn btn-ghost text-sm"><Download size={16} /> Export report</button>
      </div>

      <div className="mt-8 flex gap-1 overflow-x-auto rounded-full border border-line bg-white p-1 sm:inline-flex">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="relative shrink-0 rounded-full px-4 py-2 font-display text-sm font-semibold"
          >
            {tab === t && <motion.span layoutId="dash-tab" className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className={`relative ${tab === t ? 'on-gold' : ''}`}>
              {t}
              {t === 'Review Queue' && data && <span className="ml-1.5 rounded-full bg-rose px-1.5 text-xs text-white">{data.reviewQueue.length}</span>}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-8">
        {loading || !data ? (
          <div className="grid place-items-center py-32"><Loader2 className="animate-spin" size={36} /></div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              {tab === 'Overview' && <Overview d={data} />}
              {tab === 'Intelligence' && <Intelligence d={data} />}
              {tab === 'Review Queue' && <ReviewQueue items={data.reviewQueue} />}
              {tab === 'Models' && <Models models={data.models} />}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  )
}
