import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, LabelList,
} from 'recharts'
import {
  Landmark, MessageSquare, Bot, Users, UserCheck, Clock, AlertTriangle, TrendingUp, TrendingDown, Minus,
  Download, Lightbulb, HelpCircle, Printer,
} from 'lucide-react'
import { manageService } from '../services'
import { useAsync, useCountUp } from '../hooks'
import { LANGUAGES } from '../lib/labels'
import SentimentBar, { SENTIMENT_COLORS } from '../components/SentimentBar'
import { ConsultationSelect, Loaded, Select, Tabs, useCategories } from '../components/admin/Kit'

const AXIS = { stroke: '#9aa0ac', fontSize: 12, tickLine: false, axisLine: false }

function Kpi({ icon: Icon, label, value, accent }) {
  const [ref, v] = useCountUp(value)
  return (
    <motion.div ref={ref} whileHover={{ y: -4 }} className="card p-5">
      <span className={`grid size-10 place-items-center rounded-xl border border-line ${accent}`}>
        <Icon size={18} />
      </span>
      <p className="mt-4 font-display text-3xl font-bold tabular-nums">{(Number.isInteger(value) ? Math.round(v) : Math.round(v * 10) / 10).toLocaleString()}</p>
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

        <Panel title="Sentiment split" subtitle="AI-generated">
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
        {!d.anomalies.length && <p className="text-sm text-muted">Nothing unusual.</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {d.anomalies.map((a) => (
            <div key={a.id} className={`flex gap-3 rounded-xl border border-line p-4 ${['serious', 'critical'].includes(a.severity) ? 'bg-tint-red' : 'bg-tint-amber'}`}>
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
  const max = Math.max(1, ...items.map((i) => i.count))
  return (
    <Panel title={<span className="flex items-center gap-2"><Icon size={18} /> {title}</span>} >
      {!items.length && <p className="text-sm text-muted">None yet.</p>}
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
  const maxKw = Math.max(1, ...d.keywords.map((k) => k[1]))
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
                    <td className="py-3 font-semibold">{t.name}{t.emerging && <span className="chip ml-2 bg-tint-amber py-0">New</span>}</td>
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
    </div>
  )
}

function Share({ rows, empty }) {
  if (!rows.length) return <p className="text-sm text-muted">{empty}</p>
  return (
    <table className="w-full text-left text-sm">
      <thead className="text-xs text-muted uppercase"><tr><th className="pb-2">Name</th><th className="pb-2 text-right">Comments</th><th className="pb-2 text-right">Positive</th><th className="pb-2 text-right">Negative</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.name} className="border-t border-line"><td className="py-2 font-semibold capitalize">{r.name}</td><td className="text-right tabular-nums">{r.count}</td><td className="text-right text-pos tabular-nums">{r.positive}</td><td className="text-right text-neg tabular-nums">{r.negative}</td></tr>)}</tbody>
    </table>
  )
}

function Groups({ title, data }) {
  return (
    <Panel title={title} subtitle={`Groups with fewer than ${data.minimum} people are hidden`}>
      <Share rows={data.groups} empty="No group is large enough to show." />
      {data.suppressed > 0 && <p className="mt-3 text-xs text-muted">{data.suppressed} comments are in hidden groups.</p>}
    </Panel>
  )
}

function People({ filters }) {
  const state = useAsync(() => manageService.analyticsDetails(filters), [JSON.stringify(filters)])
  return (
    <Loaded state={state}>
      {(d) => (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Kpi icon={Users} label="Participants" value={d.engagement.participants} accent="bg-tint-blue" />
            <Kpi icon={UserCheck} label="Came back" value={d.engagement.returning} accent="bg-tint-green" />
            <Kpi icon={MessageSquare} label="Comments per person" value={d.engagement.commentsPerParticipant} accent="bg-cream" />
            <Kpi icon={Landmark} label="Of verified users took part (%)" value={d.engagement.participationRate} accent="bg-tint-amber" />
          </div>
          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="Aspects" subtitle="What each part of a comment is about, and its own sentiment"><Share rows={d.aspects} empty="No aspects yet." /></Panel>
            <Panel title="Places, organisations and projects" subtitle="Named in comments"><Share rows={d.entities} empty="None found yet." /></Panel>
            <Groups title="Stakeholder groups" data={d.stakeholders} />
            <Groups title="Divisions" data={d.divisions} />
            <Groups title="Districts" data={d.districts} />
            <Panel title="Topics discussed together"><ul className="space-y-2 text-sm">{d.topicPairs.map((p) => <li key={p.a + p.b} className="flex justify-between"><span>{p.a} + {p.b}</span><b>{p.count}</b></li>)}</ul></Panel>
          </div>
        </div>
      )}
    </Loaded>
  )
}

function Compare() {
  const all = useAsync(() => manageService.consultations({ per_page: 100 }), [])
  const [ids, setIds] = useState([])
  const state = useAsync(() => (ids.length > 1 ? manageService.compare(ids) : Promise.resolve({ consultations: [] })), [ids.join()])
  const toggle = (id) => setIds((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id].slice(-4)))
  return (
    <Panel title="Compare consultations" subtitle="Choose two to four">
      <div className="mb-5 flex flex-wrap gap-2">
        {all.data?.consultations.map((c) => <button key={c.id} aria-pressed={ids.includes(c.id)} onClick={() => toggle(c.id)} className={`chip ${ids.includes(c.id) ? 'bg-ink text-white' : 'bg-white hover:bg-cream'}`}>{c.title}</button>)}
      </div>
      <Loaded state={state}>
        {(d) => (
          <div className="grid gap-5 md:grid-cols-2">
            {d.consultations.map((c) => (
              <div key={c.id} className="rounded-xl border border-line p-4">
                <p className="font-semibold">{c.title}</p>
                <p className="mb-3 text-sm text-muted">{c.kpis.comments} comments from {c.kpis.participants} people</p>
                <SentimentBar showLegend sentiment={Object.fromEntries(c.sentiment.map((s) => [s.key, s.value]))} />
                <div className="mt-3 flex flex-wrap gap-1.5">{c.topics.slice(0, 5).map((t) => <span key={t.name} className="chip bg-peach">{t.name} · {t.count}</span>)}</div>
              </div>
            ))}
          </div>
        )}
      </Loaded>
    </Panel>
  )
}

export default function Dashboard() {
  const [filters, setFilters] = useState({ consultation_id: '', category_id: '', language: '', from: '', to: '' })
  const set = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }))
  const state = useAsync(() => manageService.analytics(filters), [JSON.stringify(filters)])
  const { data: categories } = useCategories()
  const [tab, setTab] = useState('overview')

  return (
    <div className="mx-auto max-w-7xl">
      <div className="relative flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Analytics dashboard</p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Public feedback insights</h1>
          <p className="mt-2 text-muted">Rejected and hidden comments are never counted.</p>
        </div>
        <div className="flex gap-2 print:hidden">
          <a className="btn btn-ghost text-sm" href={manageService.exportUrl({ consultation_id: filters.consultation_id, language: filters.language, from: filters.from, to: filters.to, format: 'csv' })}><Download size={16} /> Export CSV</a>
          <button className="btn btn-ghost text-sm" onClick={() => window.print()}><Printer size={16} /> Print or PDF</button>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 print:hidden">
        <ConsultationSelect value={filters.consultation_id} onChange={set('consultation_id')} />
        <Select label="Category" all="All categories" value={filters.category_id} onChange={set('category_id')} options={(categories ?? []).map((c) => [c.id, c.name])} />
        <Select label="Language" all="All languages" value={filters.language} onChange={set('language')} options={Object.entries(LANGUAGES)} />
        <input type="date" className="input w-auto py-2 text-sm" aria-label="From" value={filters.from} onChange={(e) => set('from')(e.target.value)} />
        <input type="date" className="input w-auto py-2 text-sm" aria-label="To" value={filters.to} onChange={(e) => set('to')(e.target.value)} />
      </div>

      <div className="mt-6 print:hidden"><Tabs value={tab} onChange={setTab} tabs={[['overview', 'Overview'], ['topics', 'Topics and opinions'], ['people', 'People and places'], ['compare', 'Compare']]} /></div>

      {tab === 'people' && <People filters={filters} />}
      {tab === 'compare' && <Compare />}
      {['overview', 'topics'].includes(tab) && <Loaded state={state}>{(d) => (tab === 'overview' ? <Overview d={d} /> : <Intelligence d={d} />)}</Loaded>}
    </div>
  )
}
